export const start = [
  {
    title: "把模糊的任务改成可检查的要求",
    body: `## 给一段会议记录做摘要

先拿一段虚构记录练习。把下面两行复制到你常用的对话工具里。

> 只列出已确定的行动，每行写明负责人、动作、期限。没给出的字段写“待定”。不要自行决定日期。
>
> 小林周三提交首页草图。周五可能上线，还没定。小周负责复核文案。

## 怎样知道回答可靠

| 负责人 | 动作 | 期限 |
| --- | --- | --- |
| 小林 | 提交首页草图 | 周三 |
| 小周 | 复核文案 | 待定 |

检查是否多出“周五上线”。如果有，把原文中的“可能”改成“确定”，再次对比两份答案。这个小实验能测出模型对不确定性的处理。

下一步把同一份记录存到文件，之后每次调整提示词都有相同的输入。`,
  },
  {
    title: "打开终端，建立第一个练习目录",
    body: `## 准备环境

安装 [Node.js](https://nodejs.org/) 22 或更高版本。macOS 打开终端，Windows 打开 PowerShell。逐行执行，每行按一次回车。

~~~sh
node --version
mkdir ai-notes
cd ai-notes
node -p "process.cwd()"
~~~

最后一行应该以 ai-notes 结尾。这是后面两个文件要放的地方。如果目录已存在，请换一个空目录名。

## 写入并读回

~~~sh
node -e "require('node:fs').writeFileSync('input.txt','小林周三提交首页草图。周五可能上线，还没定。小周负责复核文案。',{flag:'wx'})"
node -p "require('node:fs').readFileSync('input.txt','utf8')"
~~~

看到完整中文就可以继续。出现 EEXIST 表示已有同名文件，命令会保留原文件。出现 ENOENT 时用上面的 cwd 命令检查当前目录。关闭终端后，可以重新进入该文件夹再打开终端。`,
  },
  {
    title: "用 Node.js 调用本地模型，保存摘要",
    body: `## 先验证文件，再接模型

在上一章的目录中新建纯文本文件 run.mjs，粘贴下面的完整程序。第一轮无需模型或密钥。

~~~js
import { readFile, writeFile } from 'node:fs/promises';

const text = (await readFile('input.txt', 'utf8')).trim();
if (!text) throw Error('输入为空');
const prompt = '只列已确定的行动，逐行写负责人、动作、期限，缺失写待定。原文：' + text;
const model = process.argv[2];
if (!model) {
  console.log(prompt);
} else {
  const res = await fetch('http://127.0.0.1:11434/api/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ model, prompt, stream: false }),
    signal: AbortSignal.timeout(120000)
  });
  if (!res.ok) throw Error('模型服务返回 ' + res.status);
  const { response } = await res.json();
  if (!response?.trim()) throw Error('模型未返回文本');
  const file = 'summary-' + Date.now() + '.txt';
  await writeFile(file, response, { flag: 'wx' });
  console.log(file, response);
}
~~~

~~~sh
node run.mjs
~~~

屏幕应打印提示词和原文，这一步没有生成摘要。

## 生成第一份摘要

安装并启动 [Ollama](https://ollama.com/download)，准备一个本地文本模型。执行下列命令，把 MODEL_NAME 换成列表中已下载的本地模型名称（含标签）。列表为空时先在 Ollama 中下载模型。

~~~sh
ollama list
node run.mjs MODEL_NAME
~~~

成功时终端会显示 summary 开头的文件名和摘要。打开文件，对照第一章的两行表格检查。连接失败先确认 Ollama 已启动，404 时检查模型名称。修改提示词后再运行一次，前一份结果会保留。

接口参考 [Ollama Generate](https://docs.ollama.com/api/generate)。示例关闭流式输出，等整份 JSON 返回后再写文件。`,
  },
];
