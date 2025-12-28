// import { tool } from '@langchain/core/tools';
// import { z } from 'zod';
// import { ChatOpenAI } from "@langchain/openai";
// import { MessagesAnnotation, StateGraph } from '@langchain/langgraph';
// import { ToolMessage } from '@langchain/core/messages';
// import { config } from 'dotenv';

// config();

// /* ---------------- LLM ---------------- */

// const llm = new ChatOpenAI({
//   apiKey: process.env.OPENAI_API_KEY,
//   model: 'gpt-4o',
// });

// /* ---------------- TOOLS ---------------- */

// const multiply = tool(
//   async ({ a, b }) => `${a * b}`,
//   {
//     name: 'multiply',
//     description: 'Multiply two numbers',
//     schema: z.object({
//       a: z.number(),
//       b: z.number(),
//     }),
//   }
// );

// const add = tool(
//   async ({ a, b }) => `${a + b}`,
//   {
//     name: 'add',
//     description: 'Add two numbers',
//     schema: z.object({
//       a: z.number(),
//       b: z.number(),
//     }),
//   }
// );

// const subtraction = tool(
//   async ({ a, b }) => `${a - b}`,
//   {
//     name: 'subtraction',
//     description: 'Subtract two numbers',
//     schema: z.object({
//       a: z.number(),
//       b: z.number(),
//     }),
//   }
// );

// const divide = tool(
//   async ({ a, b }) => `${a / b}`,
//   {
//     name: 'division',
//     description: 'Divide two numbers',
//     schema: z.object({
//       a: z.number(),
//       b: z.number(),
//     }),
//   }
// );

// const tools = [add, multiply, subtraction, divide];
// const toolsByName = Object.fromEntries(tools.map(t => [t.name, t]));
// const llmWithTools = llm.bindTools(tools);

// /* ---------------- NODES ---------------- */

// async function llmCall(state) {
//   const result = await llmWithTools.invoke([
//     {
//       role: 'system',
//       content: 'You are a helpful assistant that performs arithmetic operations.',
//     },
//     ...state.messages,
//   ]);

//   return { messages: [result] };
// }

// async function toolNode(state) {
//   const results = [];
//   const lastMessage = state.messages.at(-1);

//   if (lastMessage?.tool_calls?.length) {
//     for (const toolCall of lastMessage.tool_calls) {
//       const tool = toolsByName[toolCall.name];
//       const observation = await tool.invoke(toolCall.args);

//       results.push(
//         new ToolMessage({
//           content: observation,
//           tool_call_id: toolCall.id,
//         })
//       );
//     }
//   }

//   return { messages: results };
// }

// function shouldContinue(state) {
//   const lastMessage = state.messages.at(-1);
//   if (lastMessage?.tool_calls?.length) return "Action";
//   return "__end__";
// }

// /* ---------------- GRAPH ---------------- */

// const agentBuilder = new StateGraph(MessagesAnnotation)
//   .addNode("llmCall", llmCall)
//   .addNode("tools", toolNode)
//   .addEdge("__start__", "llmCall")
//   .addConditionalEdges("llmCall", shouldContinue, {
//     Action: "tools",
//     "__end__": "__end__",
//   })
//   .addEdge("tools", "llmCall")
//   .compile();

// /* ---------------- INVOKE ---------------- */

// const messages = [
//   {
//     role: 'user',
//     content: 'Add 3 and 4 then multiply that by 10 and divide it by 2.',
//   },
// ];

// const result = await agentBuilder.invoke({ messages });
// console.log(result.messages);



//demo


import { tool } from '@langchain/core/tools';
import { z } from 'zod';
import { ChatOpenAI } from "@langchain/openai";
import { MessagesAnnotation, StateGraph } from '@langchain/langgraph';
import { ToolMessage } from '@langchain/core/messages';
import { config } from 'dotenv';

// 👉 NEW: for user input
import readline from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';

config();

/* ---------------- LLM ---------------- */

const llm = new ChatOpenAI({
  apiKey: process.env.OPENAI_API_KEY,
  model: 'gpt-4o',
});

/* ---------------- TOOLS ---------------- */

const multiply = tool(
  async ({ a, b }) => `${a * b}`,
  {
    name: 'multiply',
    description: 'Multiply two numbers',
    schema: z.object({
      a: z.number(),
      b: z.number(),
    }),
  }
);

const add = tool(
  async ({ a, b }) => `${a + b}`,
  {
    name: 'add',
    description: 'Add two numbers',
    schema: z.object({
      a: z.number(),
      b: z.number(),
    }),
  }
);

const subtraction = tool(
  async ({ a, b }) => `${a - b}`,
  {
    name: 'subtraction',
    description: 'Subtract two numbers',
    schema: z.object({
      a: z.number(),
      b: z.number(),
    }),
  }
);

const divide = tool(
  async ({ a, b }) => `${a / b}`,
  {
    name: 'division',
    description: 'Divide two numbers',
    schema: z.object({
      a: z.number(),
      b: z.number(),
    }),
  }
);

const tools = [add, multiply, subtraction, divide];
const toolsByName = Object.fromEntries(tools.map(t => [t.name, t]));
const llmWithTools = llm.bindTools(tools);

/* ---------------- NODES ---------------- */

async function llmCall(state) {
  const result = await llmWithTools.invoke([
    {
      role: 'system',
      content: 'You are a helpful assistant that performs arithmetic operations.',
    },
    ...state.messages,
  ]);

  return { messages: [result] };
}

async function toolNode(state) {
  const results = [];
  const lastMessage = state.messages.at(-1);

  if (lastMessage?.tool_calls?.length) {
    for (const toolCall of lastMessage.tool_calls) {
      const tool = toolsByName[toolCall.name];
      const observation = await tool.invoke(toolCall.args);

      results.push(
        new ToolMessage({
          content: observation,
          tool_call_id: toolCall.id,
        })
      );
    }
  }

  return { messages: results };
}

function shouldContinue(state) {
  const lastMessage = state.messages.at(-1);
  if (lastMessage?.tool_calls?.length) return "Action";
  return "__end__";
}

/* ---------------- GRAPH ---------------- */

const agentBuilder = new StateGraph(MessagesAnnotation)
  .addNode("llmCall", llmCall)
  .addNode("tools", toolNode)
  .addEdge("__start__", "llmCall")
  .addConditionalEdges("llmCall", shouldContinue, {
    Action: "tools",
    "__end__": "__end__",
  })
  .addEdge("tools", "llmCall")
  .compile();

/* ---------------- USER INPUT (CLI) ---------------- */

const rl = readline.createInterface({ input, output });

const userInput = await rl.question('Enter your arithmetic question: ');
rl.close();

/* ---------------- INVOKE AGENT ---------------- */

const messages = [
  {
    role: 'user',
    content: userInput,
  },
];

const result = await agentBuilder.invoke({ messages });

// Print final answer
console.log('\nAnswer:', result.messages.at(-1).content);
