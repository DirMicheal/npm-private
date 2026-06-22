#!/usr/bin/env node

import { Command } from 'commander';
import { execSync } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';

const program = new Command();

interface Config {
  registryUrl: string;
  adminUrl: string;
  token?: string;
}

function getConfigDir(): string {
  const homeDir = process.env.HOME || process.env.USERPROFILE || '.';
  const configDir = path.join(homeDir, '.npm-private');
  if (!fs.existsSync(configDir)) {
    fs.mkdirSync(configDir, { recursive: true });
  }
  return configDir;
}

function getConfig(): Config {
  const configPath = path.join(getConfigDir(), 'config.json');
  if (fs.existsSync(configPath)) {
    return JSON.parse(fs.readFileSync(configPath, 'utf-8'));
  }
  return {
    registryUrl: 'http://localhost:4873',
    adminUrl: 'http://localhost:3000/api',
  };
}

function saveConfig(config: Config): void {
  const configPath = path.join(getConfigDir(), 'config.json');
  fs.writeFileSync(configPath, JSON.stringify(config, null, 2));
}

function getNpmrcPath(): string {
  const homeDir = process.env.HOME || process.env.USERPROFILE || '.';
  return path.join(homeDir, '.npmrc');
}

function readNpmrc(): Record<string, string> {
  const npmrcPath = getNpmrcPath();
  const config: Record<string, string> = {};
  
  if (fs.existsSync(npmrcPath)) {
    const content = fs.readFileSync(npmrcPath, 'utf-8');
    content.split('\n').forEach(line => {
      const trimmed = line.trim();
      if (trimmed && !trimmed.startsWith('#') && trimmed.includes('=')) {
        const [key, ...valueParts] = trimmed.split('=');
        config[key.trim()] = valueParts.join('=').trim();
      }
    });
  }
  
  return config;
}

function writeNpmrc(config: Record<string, string>): void {
  const npmrcPath = getNpmrcPath();
  const lines = Object.entries(config)
    .filter(([key, value]) => key && value !== undefined)
    .map(([key, value]) => `${key}=${value}`);
  fs.writeFileSync(npmrcPath, lines.join('\n') + '\n');
}

program
  .name('npm-private')
  .description('NPM 私有仓库 CLI 工具')
  .version('1.0.0');

program
  .command('config')
  .description('配置私有仓库地址')
  .option('-r, --registry <url>', 'Registry 地址')
  .option('-a, --admin <url>', '管理后台 API 地址')
  .option('-t, --token <token>', '访问令牌')
  .action((options) => {
    const config = getConfig();
    
    if (options.registry) {
      config.registryUrl = options.registry;
    }
    if (options.admin) {
      config.adminUrl = options.admin;
    }
    if (options.token) {
      config.token = options.token;
    }
    
    saveConfig(config);
    console.log('配置已保存:');
    console.log(`  Registry: ${config.registryUrl}`);
    console.log(`  Admin API: ${config.adminUrl}`);
    console.log(`  Token: ${config.token ? '已设置' : '未设置'}`);
  });

program
  .command('login')
  .description('登录到私有仓库')
  .option('-u, --username <username>', '用户名')
  .option('-p, --password <password>', '密码')
  .action(async (options) => {
    const config = getConfig();
    
    const inquirer = await import('inquirer');
    const chalk = (await import('chalk')).default;
    const ora = (await import('ora')).default;
    const axios = (await import('axios')).default;
    
    const answers = await inquirer.default.prompt([
      {
        type: 'input',
        name: 'username',
        message: '用户名:',
        when: !options.username,
      },
      {
        type: 'password',
        name: 'password',
        message: '密码:',
        when: !options.password,
      },
    ]);
    
    const username = options.username || answers.username;
    const password = options.password || answers.password;
    
    const spinner = ora('正在登录...').start();
    
    try {
      const response = await axios.post(`${config.adminUrl}/auth/login`, {
        username,
        password,
      });
      
      config.token = response.data.accessToken;
      saveConfig(config);
      
      const npmrc = readNpmrc();
      const registryHost = new URL(config.registryUrl).hostname;
      npmrc[`//${registryHost}/:_authToken`] = config.token;
      npmrc['registry'] = config.registryUrl + '/';
      writeNpmrc(npmrc);
      
      spinner.succeed(chalk.green('登录成功！'));
      console.log(`欢迎, ${username}！`);
    } catch (error: any) {
      spinner.fail(chalk.red('登录失败'));
      console.error(error.response?.data?.message || error.message);
      process.exit(1);
    }
  });

program
  .command('logout')
  .description('登出私有仓库')
  .action(() => {
    const config = getConfig();
    const npmrc = readNpmrc();
    
    delete config.token;
    saveConfig(config);
    
    try {
      const registryHost = new URL(config.registryUrl).hostname;
      delete npmrc[`//${registryHost}/:_authToken`];
      writeNpmrc(npmrc);
    } catch {}
    
    console.log('已登出');
  });

program
  .command('use')
  .description('切换 registry 到私有仓库')
  .action(() => {
    const config = getConfig();
    const npmrc = readNpmrc();
    
    npmrc['registry'] = config.registryUrl + '/';
    
    if (config.token) {
      const registryHost = new URL(config.registryUrl).hostname;
      npmrc[`//${registryHost}/:_authToken`] = config.token;
    }
    
    writeNpmrc(npmrc);
    console.log(`已切换到私有仓库: ${config.registryUrl}`);
  });

program
  .command('use-public')
  .description('切换回公共 npm registry')
  .action(() => {
    const npmrc = readNpmrc();
    npmrc['registry'] = 'https://registry.npmjs.org/';
    writeNpmrc(npmrc);
    console.log('已切换到公共 npm 仓库: https://registry.npmjs.org/');
  });

program
  .command('publish')
  .description('发布当前包到私有仓库')
  .allowUnknownOption()
  .action(() => {
    const config = getConfig();
    
    try {
      execSync(`npm publish --registry ${config.registryUrl}`, {
        stdio: 'inherit',
      });
      console.log('发布成功！');
    } catch (error) {
      console.error('发布失败');
      process.exit(1);
    }
  });

program
  .command('install [packages...]')
  .description('从私有仓库安装包')
  .allowUnknownOption()
  .action((packages) => {
    const config = getConfig();
    const args = process.argv.slice(process.argv.indexOf('install') + 1);
    
    try {
      execSync(`npm install --registry ${config.registryUrl} ${args.join(' ')}`, {
        stdio: 'inherit',
      });
    } catch (error) {
      process.exit(1);
    }
  });

program
  .command('token')
  .description('访问令牌管理')
  .subcommand('list', '列出所有令牌')
  .subcommand('create', '创建新令牌')
  .subcommand('delete <id>', '删除令牌');

program
  .command('whoami')
  .description('显示当前登录用户')
  .action(async () => {
    const config = getConfig();
    const axios = (await import('axios')).default;
    
    if (!config.token) {
      console.log('未登录');
      process.exit(0);
    }
    
    try {
      const response = await axios.get(`${config.adminUrl}/auth/profile`, {
        headers: { Authorization: `Bearer ${config.token}` },
      });
      console.log(`当前用户: ${response.data.user.username}`);
      console.log(`角色: ${response.data.user.role}`);
    } catch (error) {
      console.log('Token 无效或已过期');
    }
  });

program
  .command('status')
  .description('显示当前配置状态')
  .action(() => {
    const config = getConfig();
    const npmrc = readNpmrc();
    
    console.log('=== NPM 私有仓库配置 ===');
    console.log(`Registry: ${config.registryUrl}`);
    console.log(`Admin API: ${config.adminUrl}`);
    console.log(`Token: ${config.token ? '已设置' : '未设置'}`);
    console.log(`\n当前 npm registry: ${npmrc.registry || '默认'}`);
  });

program.parse(process.argv);
