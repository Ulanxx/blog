export type Resource = { name: string; kind: string; url: string; action: string };
export type LearningPath = { id: string; title: string; summary: string; goal: string; resources: Resource[] };

// 原课程保留在各维护方站点；这里仅维护路径、链接与学习建议。
export const learningPaths: LearningPath[] = [
  {
    id: "hello-agents", title: "中文主线：从零构建 Agent",
    summary: "以 Hello-Agents 为主课，先理解循环，再动手实现和扩展。",
    goal: "完成一个能选择工具、读取结果并给出回答的小 Agent，记录一次失败与修复。",
    resources: [
      { name: "Hello-Agents", kind: "中文主课", url: "https://github.com/datawhalechina/hello-agents", action: "从项目目录进入教程，先学习基础与智能体范式，再按自己的进度完成实践章节。" },
      { name: "Agent-Learning-Hub", kind: "路线与资料库", url: "https://github.com/datawhalechina/Agent-Learning-Hub", action: "遇到陌生概念时查找补充资料，回到主课继续练习。" },
      { name: "HelloAgents", kind: "配套框架", url: "https://github.com/jjyaoao/HelloAgents", action: "完成基础练习后阅读配套实现，对照自己写的循环和工具接口。" },
    ],
  },
  {
    id: "microsoft", title: "英文主线：Agent 设计与应用",
    summary: "跟随 Microsoft 的课程理解设计模式、工具和应用开发。",
    goal: "选一个课程示例，改写任务与工具，解释每次调用的输入和输出。",
    resources: [
      { name: "AI Agents for Beginners", kind: "英文主课", url: "https://github.com/microsoft/ai-agents-for-beginners", action: "按仓库课程目录依次学习 Agent 基础、设计模式与工具调用，再选择规划、记忆或安全章节深入。" },
      { name: "OpenAI Cookbook", kind: "官方示例", url: "https://github.com/openai/openai-cookbook", action: "找到与当前课程实验相关的工具调用或 Agent 示例，对照实现。" },
      { name: "Claude Cookbooks", kind: "官方示例", url: "https://github.com/anthropics/claude-cookbooks", action: "选一个相关示例，与前面的工具接口和提示方式比较。" },
    ],
  },
  {
    id: "hugging-face", title: "动手主线：Hugging Face Agents Course",
    summary: "通过课程单元与项目练习，把工具使用和 Agent 应用串起来。",
    goal: "完成课程中的一个实践任务，并整理可复现的运行说明。",
    resources: [
      { name: "Hugging Face Agents Course", kind: "官方课程", url: "https://huggingface.co/learn/agents-course", action: "从课程首页按单元学习基础，再按说明完成框架和实践单元。" },
      { name: "Agents Course 仓库", kind: "课程源码", url: "https://github.com/huggingface/agents-course", action: "配合课程查阅材料和示例；遇到环境或版本问题先看仓库说明。" },
      { name: "GenAI Agents", kind: "项目教程", url: "https://github.com/NirDiamant/GenAI_Agents", action: "选一个与课程项目接近的示例，尝试替换数据或工具并记录结果。" },
    ],
  },
  {
    id: "foundations", title: "补基础：模型、提示词与 RAG",
    summary: "主线中遇到知识缺口时按需查阅，不必先读完全部资料。",
    goal: "用自己的话说明模型调用、检索和最终回答之间的数据流。",
    resources: [
      { name: "Generative AI for Beginners", kind: "入门课程", url: "https://github.com/microsoft/generative-ai-for-beginners", action: "先补生成式 AI 与应用开发基础，按目录选择对应章节。" },
      { name: "llm-cookbook", kind: "中文课程资料", url: "https://github.com/datawhalechina/llm-cookbook", action: "补提示词、应用开发和检索相关课程，再回到主线。" },
      { name: "happy-llm", kind: "中文原理教程", url: "https://github.com/datawhalechina/happy-llm", action: "需要理解模型训练与推理时选读对应章节。" },
      { name: "RAG Techniques", kind: "RAG 示例库", url: "https://github.com/NirDiamant/RAG_Techniques", action: "挑一个检索示例运行并比较检索结果；不要把所有技术一次加进项目。" },
    ],
  },
  {
    id: "build", title: "手写 Agent：从循环到运行时",
    summary: "理解控制流、工具调用和上下文管理，再对照现成框架。",
    goal: "实现一个有工具调用、错误处理和执行记录的最小循环。",
    resources: [
      { name: "How-Agentic", kind: "中文实践教程", url: "https://github.com/datawhalechina/how-agentic", action: "先跟着教程理解并实现智能体的基本组成。" },
      { name: "learn-claude-code", kind: "手写教程", url: "https://github.com/shareAI-lab/learn-claude-code", action: "阅读并动手实现工具循环，再研究上下文和运行时。" },
      { name: "agent-study", kind: "实践教程", url: "https://github.com/Callous-0923/agent-study", action: "选一个与当前项目相关的可运行示例，比较其调用和错误处理。" },
      { name: "tiny-universe", kind: "底层实现教程", url: "https://github.com/datawhalechina/tiny-universe", action: "想继续深入时，从 Tiny Agent 或 Tiny RAG 入手。" },
    ],
  },
  {
    id: "production", title: "项目与进阶：从示例到可靠运行",
    summary: "先选一个实际任务，再按需学习框架、评估和部署。",
    goal: "为一个项目准备固定测试样本，记录结果、失败原因和下一次修改。",
    resources: [
      { name: "awesome-llm-apps", kind: "项目合集", url: "https://github.com/Shubhamsaboo/awesome-llm-apps", action: "挑一个范围小、能复现的项目作为实践起点。" },
      { name: "Agents Towards Production", kind: "生产实践教程", url: "https://github.com/NirDiamant/agents-towards-production", action: "为项目补充评测、观测和安全边界。" },
      { name: "AgentGuide", kind: "工程进阶资料", url: "https://github.com/adongwanai/AgentGuide", action: "按项目需要选择上下文、RAG 或 Harness 等主题深入。" },
      { name: "OpenAI Agents SDK", kind: "官方框架", url: "https://github.com/openai/openai-agents-python", action: "需要框架时，以已有小项目为例了解工具和运行追踪。" },
      { name: "LangGraph", kind: "官方框架", url: "https://github.com/langchain-ai/langgraph", action: "比较状态与工作流的表达方式；可配合 LangChain Academy 的课程学习。" },
      { name: "LangChain Academy", kind: "官方课程", url: "https://academy.langchain.com/", action: "选择与当前 LangGraph 版本相符的课程。" },
      { name: "Google ADK", kind: "官方框架", url: "https://github.com/google/adk-python", action: "阅读官方文档和示例，比较不同框架如何组织 Agent 和工具。" },
      { name: "ADK Samples", kind: "官方示例", url: "https://github.com/google/adk-samples", action: "挑一个与任务相近的示例，验证所需运行环境。" },
    ],
  },
];
