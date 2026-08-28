#!/usr/bin/env node

/**
 * Linux 开发板配置规范检测脚本。
 *
 * 使用方法：
 *   node .scripts/validate-boards-compliance.js <开发板名>
 *   node .scripts/validate-boards-compliance.js --all
 *   node .scripts/validate-boards-compliance.js --changed
 */

const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

class BoardValidator {
  constructor() {
    this.issues = [];
  }

  addIssue(type, category, board, message, suggestion = '') {
    this.issues.push({ type, category, board, message, suggestion });
  }

  runGit(args) {
    return execFileSync('git', args, { encoding: 'utf8' });
  }

  getChangedFiles() {
    try {
      const changedFiles = [];
      const collect = output => {
        changedFiles.push(...output.trim().split(/\r?\n/).filter(Boolean));
      };

      if (process.env.GITHUB_EVENT_NAME === 'pull_request') {
        console.log('🔍 检测模式: GitHub PR');
        const baseBranch = process.env.GITHUB_BASE_REF;
        if (!baseBranch) {
          throw new Error('GITHUB_BASE_REF 未设置');
        }

        const baseRefs = [`origin/${baseBranch}`, baseBranch];
        let lastError;
        for (const baseRef of baseRefs) {
          try {
            collect(this.runGit(['diff', '--name-only', `${baseRef}...HEAD`]));
            lastError = undefined;
            break;
          } catch (error) {
            lastError = error;
          }
        }
        if (lastError) throw lastError;
      } else if (process.env.GITHUB_EVENT_NAME === 'push') {
        console.log('🔍 检测模式: GitHub Push');
        const beforeSha = process.env.GITHUB_BEFORE_SHA;
        if (beforeSha && !/^0+$/.test(beforeSha)) {
          collect(this.runGit(['diff', '--name-only', beforeSha, 'HEAD']));
        } else {
          const emptyTree = this.runGit(['hash-object', '-t', 'tree', '/dev/null']).trim();
          collect(this.runGit(['diff', '--name-only', emptyTree, 'HEAD']));
        }
      } else {
        console.log('🔍 检测模式: 本地开发');
        const baseRefs = ['origin/main', 'main'];
        let foundBase = false;
        for (const baseRef of baseRefs) {
          try {
            collect(this.runGit(['diff', '--name-only', `${baseRef}...HEAD`]));
            foundBase = true;
            break;
          } catch {
            // 尝试下一个本地基准。
          }
        }
        if (!foundBase) {
          try {
            collect(this.runGit(['diff', '--name-only', 'HEAD^', 'HEAD']));
          } catch {
            collect(this.runGit(['show', '--pretty=', '--name-only', 'HEAD']));
          }
        }
        collect(this.runGit(['diff', '--name-only', 'HEAD']));
        collect(this.runGit(['ls-files', '--others', '--exclude-standard']));
      }

      return [...new Set(changedFiles)];
    } catch (error) {
      console.error('⚠️  无法获取 git 变更信息:', error.message);
      if (process.env.GITHUB_ACTIONS === 'true') {
        throw error;
      }
      return [];
    }
  }

  extractBoardsFromChangedFiles(changedFiles) {
    const boards = new Set();

    for (const file of changedFiles) {
      const parts = file.split(/[\\/]/);
      if (parts.length < 2) continue;

      const boardName = parts[0];
      if (boardName.startsWith('.') || boardName === 'node_modules' || boardName === 'test') {
        continue;
      }
      boards.add(boardName);
    }

    return [...boards];
  }

  getChangedBoards() {
    console.log('🔍 检测 PR/提交中的变更文件...\n');
    const changedFiles = this.getChangedFiles();

    if (changedFiles.length === 0) {
      console.log('ℹ️  未检测到文件变更');
      return [];
    }

    console.log(`📝 发现 ${changedFiles.length} 个变更文件`);
    const validatorChanged = changedFiles.includes('.scripts/validate-boards-compliance.js');
    const boards = validatorChanged
      ? this.getAllBoardNames()
      : this.extractBoardsFromChangedFiles(changedFiles).filter(boardName =>
        this.isPotentialBoardDirectory(boardName, changedFiles),
      );

    if (validatorChanged) {
      console.log('🔄 检测脚本已变更，改为验证全部开发板');
    }

    if (boards.length === 0) {
      console.log('\n✅ 本次变更未涉及开发板目录\n');
      return [];
    }

    console.log(`\n📦 本次变更涉及 ${boards.length} 个开发板:`);
    boards.forEach(board => console.log(`   - ${board}`));
    console.log('');
    return boards;
  }

  isPotentialBoardDirectory(boardName, changedFiles = []) {
    const boardPath = path.join(process.cwd(), boardName);
    if (!fs.existsSync(boardPath) || !fs.statSync(boardPath).isDirectory()) return false;
    const hasBoardMarker = [
      path.join(boardPath, 'package.json'),
      path.join(boardPath, 'board.json'),
      path.join(boardPath, 'template', 'package.json'),
    ].some(filePath => fs.existsSync(filePath));
    if (hasBoardMarker) return true;

    const normalizedPrefix = `${boardName}/`;
    return changedFiles.some(file => {
      const normalizedFile = file.replace(/\\/g, '/');
      if (!normalizedFile.startsWith(normalizedPrefix)) return false;
      const relativeFile = normalizedFile.slice(normalizedPrefix.length);
      return ['package.json', 'board.json', 'board.webp'].includes(relativeFile)
        || relativeFile.startsWith('template/');
    });
  }

  getAllBoardNames() {
    const repositoryRoot = process.cwd();
    return fs.readdirSync(repositoryRoot, { withFileTypes: true })
      .filter(entry => entry.isDirectory() && !entry.name.startsWith('.'))
      .filter(entry => entry.name !== 'node_modules' && entry.name !== 'test')
      .map(entry => entry.name)
      .filter(boardName => this.isPotentialBoardDirectory(boardName));
  }

  validateRequiredFiles(boardName, boardPath) {
    const files = {
      'package.json': path.join(boardPath, 'package.json'),
      'board.json': path.join(boardPath, 'board.json'),
      'board.webp': path.join(boardPath, 'board.webp'),
      'template/package.json': path.join(boardPath, 'template', 'package.json'),
    };

    let valid = true;
    for (const [fileName, filePath] of Object.entries(files)) {
      if (!fs.existsSync(filePath)) {
        valid = false;
        this.addIssue('error', '文件结构', boardName, `缺少 ${fileName} 文件`, `创建 ${fileName} 文件`);
        console.log(`  ❌ 缺少 ${fileName}`);
      }
    }
    return valid ? files : null;
  }

  validateBoard(boardPath) {
    const boardName = path.basename(boardPath);
    console.log(`\n🔍 检测开发板: ${boardName}`);
    console.log('='.repeat(50));

    const files = this.validateRequiredFiles(boardName, boardPath);
    if (!files) {
      return { boardName, issues: this.issues.filter(issue => issue.board === boardName) };
    }

    try {
      const boardPackage = JSON.parse(fs.readFileSync(files['package.json'], 'utf8'));
      const board = JSON.parse(fs.readFileSync(files['board.json'], 'utf8'));
      const templatePackage = JSON.parse(fs.readFileSync(files['template/package.json'], 'utf8'));

      console.log('\n📦 开发板信息:');
      console.log(`  名称: ${boardPackage.name || 'N/A'}`);
      console.log(`  版本: ${boardPackage.version || 'N/A'}`);
      console.log(`  昵称: ${boardPackage.nickname || 'N/A'}`);

      this.checkBasicFields(boardName, boardPackage);
      this.checkLinuxPythonContract(boardName, board);
      this.checkSDKVersionConsistency(boardName, boardPackage, board);
      this.checkTemplateDependencies(boardName, boardPackage, templatePackage);
    } catch (error) {
      this.addIssue('error', 'JSON格式', boardName, `JSON解析失败: ${error.message}`, '修复 JSON 语法错误');
      console.log(`  ❌ JSON解析失败: ${error.message}`);
    }

    return { boardName, issues: this.issues.filter(issue => issue.board === boardName) };
  }

  checkBasicFields(boardName, boardPackage) {
    console.log('\n📋 检测 npm 包基础字段...');
    const expectedPackageName = `@aily-project-linux/board-${boardName}`;
    const requiredFields = [
      { field: 'name', pattern: /^@aily-project-linux\/board-[a-z0-9][a-z0-9_-]*$/ },
      { field: 'version', pattern: /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/ },
      { field: 'description' },
      { field: 'nickname' },
      { field: 'brand' },
    ];

    for (const { field, pattern } of requiredFields) {
      const value = boardPackage[field];
      const issueType = field === 'name' || field === 'version' ? 'error' : 'warning';
      if (typeof value !== 'string' || value.trim() === '') {
        this.addIssue(issueType, '基础字段', boardName, `缺少 ${field} 字段`, `添加 ${field} 字段`);
        console.log(`  ${issueType === 'error' ? '❌' : '⚠️'}  缺少字段: ${field}`);
      } else if (pattern && !pattern.test(value)) {
        this.addIssue(issueType, '基础字段', boardName, `${field} 格式不正确: ${value}`, `修正 ${field} 格式`);
        console.log(`  ${issueType === 'error' ? '❌' : '⚠️'}  字段格式错误: ${field}`);
      } else if (field === 'name' && value !== expectedPackageName) {
        this.addIssue('error', '基础字段', boardName, `name 与目录不匹配: ${value}`, `将 name 改为 ${expectedPackageName}`);
        console.log(`  ❌ name 应为: ${expectedPackageName}`);
      } else {
        console.log(`  ✅ ${field}: ${value}`);
      }
    }
  }

  checkLinuxPythonContract(boardName, board) {
    console.log('\n🐍 检测 Linux/Python 契约...');

    if (board.core !== 'linux:python') {
      this.addIssue('error', 'Linux/Python契约', boardName, `board.json core 必须为 "linux:python"，当前为 ${JSON.stringify(board.core)}`, '将 core 设置为 "linux:python"');
      console.log('  ❌ core 必须为 linux:python');
    } else {
      console.log('  ✅ core: linux:python');
    }

    if (!Array.isArray(board.mode) || board.mode.length !== 1 || board.mode[0] !== 'python') {
      this.addIssue('error', 'Linux/Python契约', boardName, `board.json mode 必须为 ["python"]，当前为 ${JSON.stringify(board.mode)}`, '将 mode 设置为 ["python"]');
      console.log('  ❌ mode 必须为 ["python"]');
    } else {
      console.log('  ✅ mode: ["python"]');
    }

    const allowedConnectors = new Set(['ssh', 'serial']);
    if (!Array.isArray(board.connector) || board.connector.length === 0 || board.connector.some(connector => !allowedConnectors.has(connector))) {
      this.addIssue('error', 'Linux/Python契约', boardName, `board.json connector 只能包含 ssh/serial，当前为 ${JSON.stringify(board.connector)}`, '至少配置一个 ssh 或 serial 连接器');
      console.log('  ❌ connector 只能包含 ssh/serial，且不能为空');
    } else {
      console.log(`  ✅ connector: ${board.connector.join(', ')}`);
    }
  }

  checkSDKVersionConsistency(boardName, boardPackage, board) {
    console.log('\n🛠️  检测 SDK 版本一致性...');

    if (board.core === 'linux:python') {
      console.log('  ✅ Linux/Python 板卡无需 Arduino SDK 依赖');
      return;
    }

    if (!boardPackage.boardDependencies) {
      this.addIssue('warning', 'SDK版本', boardName, '缺少 boardDependencies 字段', '添加 boardDependencies 配置');
      console.log('  ⚠️  缺少 boardDependencies');
      return;
    }

    for (const [dependency, version] of Object.entries(boardPackage.boardDependencies)) {
      if (dependency.startsWith('@aily-project-linux/sdk-') && version !== boardPackage.version) {
        this.addIssue('warning', 'SDK版本', boardName, `SDK版本不匹配: ${dependency} board(${boardPackage.version}) != sdk(${version})`, `将 ${dependency} 版本更新为 "${boardPackage.version}"`);
        console.log(`  ⚠️  SDK版本不匹配: ${dependency}@${version}`);
      }
    }
  }

  checkTemplateDependencies(boardName, boardPackage, templatePackage) {
    console.log('\n📦 检测 template 依赖...');
    const dependencies = templatePackage.dependencies;
    if (!dependencies || typeof dependencies !== 'object' || Array.isArray(dependencies)) {
      this.addIssue('error', 'Template依赖', boardName, 'template/package.json 缺少 dependencies 字段', '添加 dependencies 配置');
      console.log('  ❌ template 缺少 dependencies');
      return;
    }

    const boardDependencies = Object.keys(dependencies).filter(dependency => dependency.startsWith('@aily-project-linux/board-'));
    const expectedDependency = boardPackage.name;
    const expectedVersion = boardPackage.version;

    if (boardDependencies.length !== 1) {
      const message = boardDependencies.length === 0
        ? 'template/package.json 中缺少 board 依赖'
        : `template/package.json 中有多个 board 依赖: ${boardDependencies.join(', ')}`;
      this.addIssue('error', 'Template依赖', boardName, message, `只保留 "${expectedDependency}": "${expectedVersion}"`);
      console.log(`  ❌ board 依赖数量应为 1，当前为 ${boardDependencies.length}`);
      return;
    }

    const actualDependency = boardDependencies[0];
    const actualVersion = dependencies[actualDependency];

    if (actualDependency !== expectedDependency) {
      this.addIssue('error', 'Template依赖', boardName, `board 依赖名称不匹配: "${actualDependency}" 应为 "${expectedDependency}"`, `将 "${actualDependency}" 改为 "${expectedDependency}"`);
      console.log(`  ❌ board 依赖名称不匹配: ${actualDependency}`);
    } else {
      console.log(`  ✅ board 依赖名称正确: ${actualDependency}`);
    }

    if (typeof actualVersion !== 'string' || actualVersion.replace(/^[~^]/, '') !== expectedVersion) {
      this.addIssue('error', 'Template依赖', boardName, `board 依赖版本不匹配: ${JSON.stringify(actualVersion)} 应为 "${expectedVersion}"`, `将版本更新为 "${expectedVersion}"`);
      console.log(`  ❌ board 依赖版本不匹配: ${actualVersion} != ${expectedVersion}`);
    } else {
      console.log(`  ✅ board 依赖版本正确: ${expectedVersion}`);
    }
  }

  validateAllBoards() {
    const repositoryRoot = process.cwd();
    const boards = this.getAllBoardNames();

    console.log(`🔍 发现 ${boards.length} 个开发板目录\n`);
    const results = boards.map(board => this.validateBoard(path.join(repositoryRoot, board)));
    const pass = results.filter(result => result.issues.length === 0).length;
    const partial = results.filter(result => !result.issues.some(issue => issue.type === 'error') && result.issues.length > 0).length;
    const fail = results.filter(result => result.issues.some(issue => issue.type === 'error')).length;
    const percentage = count => results.length === 0 ? 0 : Math.round(count / results.length * 100);

    console.log('\n' + '='.repeat(60));
    console.log('🏆 开发板检测统计报告');
    console.log('='.repeat(60));
    console.log(`📊 共检测开发板: ${results.length} 个`);
    console.log(`✅ 完全合规 (无错误无警告): ${pass} 个 (${percentage(pass)}%)`);
    console.log(`⚠️  部分合规 (无错误有警告): ${partial} 个 (${percentage(partial)}%)`);
    console.log(`❌ 需要修复 (有错误): ${fail} 个 (${percentage(fail)}%)`);

    for (const result of results.filter(item => item.issues.length > 0)) {
      const errors = result.issues.filter(issue => issue.type === 'error').length;
      const warnings = result.issues.filter(issue => issue.type === 'warning').length;
      console.log(`  ${errors > 0 ? '❌' : '⚠️'} ${result.boardName}: ${errors}错误 ${warnings}警告`);
    }

    return { total: results.length, pass, partial, fail, results };
  }

  generateBoardReport(boardName, issues) {
    console.log(`\n📊 ${boardName} 检测报告`);
    console.log('='.repeat(30));

    if (issues.length === 0) {
      console.log('🎉 所有检测项均通过！');
      return true;
    }

    for (const issue of issues) {
      const icon = issue.type === 'error' ? '❌' : issue.type === 'warning' ? '⚠️' : '💡';
      console.log(`  ${icon} [${issue.category}] ${issue.message}`);
      if (issue.suggestion) console.log(`     💡 建议: ${issue.suggestion}`);
    }
    return !issues.some(issue => issue.type === 'error');
  }
}

async function main() {
  const args = process.argv.slice(2);
  if (args.length > 1) {
    throw new Error(`参数过多: ${args.slice(1).join(' ')}`);
  }
  const [argument] = args;
  const validator = new BoardValidator();

  if (!argument || argument === '--help') {
    console.log(`
Linux 开发板配置规范检测工具

使用方法:
  node .scripts/validate-boards-compliance.js <开发板名>
  node .scripts/validate-boards-compliance.js --all
  node .scripts/validate-boards-compliance.js --changed

检测范围:
  ✅ npm 包名、版本及基础字段
  ✅ Linux/Python core、mode 与 connector 契约
  ✅ Template 中唯一 board 依赖、名称及版本
`);
    return;
  }

  let success = true;

  if (argument === '--all') {
    success = validator.validateAllBoards().fail === 0;
  } else if (argument === '--changed') {
    const boards = validator.getChangedBoards();
    for (const board of boards) {
      const result = validator.validateBoard(path.resolve(board));
      if (!validator.generateBoardReport(result.boardName, result.issues)) success = false;
    }
    if (boards.length === 0) console.log('✅ 无需检测开发板配置');
  } else {
    const boardPath = path.resolve(argument);
    if (!fs.existsSync(boardPath)) {
      console.error(`❌ 开发板目录不存在: ${boardPath}`);
      process.exit(1);
    }
    const result = validator.validateBoard(boardPath);
    success = validator.generateBoardReport(result.boardName, result.issues);
  }

  process.exit(success ? 0 : 1);
}

if (require.main === module) {
  main().catch(error => {
    console.error('❌ 检测过程中发生错误:', error);
    process.exit(1);
  });
}

module.exports = BoardValidator;
