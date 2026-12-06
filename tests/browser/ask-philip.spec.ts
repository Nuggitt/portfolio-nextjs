import { expect, test as base, type Page } from "@playwright/test";
import { CHAT_LIMITS, PORTFOLIO_LINKS, type ChatEvent, type ChatMessage, type ChatModelOption } from "../../src/lib/ai/chat-contract";

type Payload = { message: string; history: ChatMessage[]; model?: string; lastModel?: string };

const preferred = { id: "m_a8f1", label: "Local Small" } satisfies ChatModelOption;
const alternate = { id: "m_b192", label: "Local Large" } satisfies ChatModelOption;

// Fail closed if a browser test misses its chat mock or tries a third-party host.
const test = base.extend<{ networkGuard: void }>({
  networkGuard: [async ({ page, baseURL }, use) => {
    const unexpected: string[] = [];
    await page.route("**/*", (route) => {
      const request = route.request();
      const url = new URL(request.url());
      if (url.origin === baseURL) {
        if (url.pathname !== "/api/chat") return route.continue();
        if (request.method() === "GET") return route.fulfill({ json: { models: [preferred, alternate] } });
      }
      unexpected.push(route.request().url());
      return route.abort();
    });
    await use();
    expect(unexpected).toEqual([]);
  }, { auto: true }],
});

const assistant = (page: Page) => page.getByRole("region", { name: "Ask Philip AI", exact: true });
const history = (page: Page) => assistant(page).getByRole("region", { name: "Conversation history" });
const question = (page: Page) => assistant(page).getByRole("textbox", { name: "Your question" });
const modelPicker = (page: Page) => assistant(page).getByRole("combobox", { name: "Preferred model" });
const encode = (...events: ChatEvent[]) => events.map((event) => JSON.stringify(event) + "\n").join("");

async function send(page: Page, message: string) {
  await question(page).fill(message);
  await question(page).press("Enter");
}

test("centres the heading and avatar with a wide assistant below them on desktop", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const chat = assistant(page);
  await expect(chat.getByRole("heading", { name: "Ask Philip AI" })).toBeVisible();
  const avatar = page.getByRole("img", { name: "3D avatar of Philip coding on a laptop at his desk" });
  const [introBox, avatarBox, chatBox, featuredBox] = await Promise.all([
    page.getByRole("heading", { level: 1 }).boundingBox(),
    avatar.boundingBox(),
    chat.boundingBox(),
    page.getByRole("region", { name: "Lisberg Threads is live" }).boundingBox(),
  ]);
  expect(introBox!.x + introBox!.width).toBeLessThan(avatarBox!.x);
  expect(Math.abs((introBox!.x + avatarBox!.x + avatarBox!.width) / 2 - 720)).toBeLessThanOrEqual(24);
  expect(chatBox!.y).toBeGreaterThan(avatarBox!.y + avatarBox!.height);
  expect(chatBox!.x).toBeLessThanOrEqual(introBox!.x);
  expect(chatBox!.x + chatBox!.width).toBeGreaterThanOrEqual(avatarBox!.x + avatarBox!.width);
  expect(chatBox!.width).toBeGreaterThan(chatBox!.height);
  expect(featuredBox!.width).toBeLessThanOrEqual(1024);
  expect(await chat.evaluate((element) => element.closest('[role="img"]') === null)).toBe(true);

  const card = chat.locator(":scope > div").first();
  const cardBackground = () => card.evaluate((element) => getComputedStyle(element).backgroundColor);
  const light = await cardBackground();
  await page.getByRole("button", { name: "Switch to dark mode" }).click();
  await expect(page.locator("html")).toHaveClass(/\bdark\b/);
  await expect.poll(cardBackground).not.toBe(light);
  await page.getByRole("button", { name: "Switch to light mode" }).click();
  await expect.poll(cardBackground).toBe(light);
});

test("stacks the chat immediately after the avatar without horizontal overflow on mobile", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/");
  const chat = assistant(page);
  const avatar = page.getByRole("img", { name: "3D avatar of Philip coding on a laptop at his desk" });
  const [avatarBox, chatBox] = await Promise.all([avatar.boundingBox(), chat.boundingBox()]);
  expect(chatBox!.y).toBeGreaterThan(avatarBox!.y + avatarBox!.height);
  expect(chatBox!.y - (avatarBox!.y + avatarBox!.height)).toBeLessThanOrEqual(40);
  expect(chatBox!.x).toBeGreaterThanOrEqual(0);
  expect(chatBox!.x + chatBox!.width).toBeLessThanOrEqual(375);
  await expect(modelPicker(page)).toBeVisible();
  await expect(question(page)).toBeEditable();
});

test("submits each static suggestion and provides accessible links when unavailable", async ({ page, baseURL }) => {
  const requests: Payload[] = [];
  await page.route(new URL("/api/chat", baseURL).href, (route) => {
    if (route.request().method() === "GET") return route.fulfill({ status: 503 });
    expect(route.request().method()).toBe("POST");
    requests.push(route.request().postDataJSON());
    return route.fulfill({ status: 503, json: { code: "unavailable" } });
  });
  await page.goto("/");
  const chat = assistant(page);
  await expect(chat.getByText(/don’t paste sensitive information/i)).toBeVisible();
  await expect(modelPicker(page)).toBeDisabled();
  await expect(modelPicker(page)).toHaveValue("");
  await expect(modelPicker(page).getByRole("option", { name: "Auto" })).toHaveCount(1);
  const suggestionList = chat.getByRole("list", { name: "Try a question" });
  const suggestions = suggestionList.getByRole("button");
  await expect(suggestions).toHaveCount(6);
  const prompts = [
    ["Technical strengths", "What are Philip's strongest technical skills?"],
    ["Work experience", "What professional experience does Philip have?"],
    ["AI projects", "Tell me about Philip's AI projects."],
    [".NET experience", "Does Philip have experience with .NET?"],
    ["Current studies", "What is Philip currently studying?"],
    ["Fit for a junior role", "How does Philip fit a junior software developer position?"],
  ] as const;
  expect(requests).toEqual([]);

  for (const [index, [label, prompt]] of prompts.entries()) {
    const suggestion = suggestionList.getByRole("button", { name: label, exact: true });
    // Key navigation also exercises focus restoration when the suggestions disappear.
    if (index === 0) {
      await suggestion.press("Enter");
      await expect(question(page)).toBeFocused();
    } else {
      await suggestion.click();
    }
    await expect(chat.getByRole("alert")).toContainText("unavailable right now");
    expect(requests[index]).toEqual({ message: prompt, history: [] });
    await chat.getByRole("button", { name: "Clear conversation" }).click();
    await expect(suggestions).toHaveCount(6);
  }
  expect(requests).toHaveLength(6);
  const fallback = chat.getByRole("navigation", { name: "Portfolio links" });
  await expect(fallback.getByRole("link", { name: "English CV" })).toHaveAttribute("href", PORTFOLIO_LINKS.cvEn);
  await expect(fallback.getByRole("link", { name: "Danish CV" })).toHaveAttribute("href", PORTFOLIO_LINKS.cvDa);
  await expect(fallback.getByRole("link", { name: "Projects" })).toHaveAttribute("href", PORTFOLIO_LINKS.projects);
  await expect(fallback.getByRole("link", { name: "Contact Philip" })).toHaveAttribute("href", PORTFOLIO_LINKS.contact);
});

type MockRequest = { payload: Payload; aborted: boolean; push(chunk: string): void; close(): void };
declare global {
  interface Window { mockChatRequests: MockRequest[] }
}

async function installStreamMock(page: Page) {
  // Playwright's route.fulfill buffers the body. Deliver manually paced chunks
  // from a real ReadableStream instead, including signal-driven cancellation.
  await page.addInitScript(() => {
    const requests: MockRequest[] = [];
    window.mockChatRequests = requests;
    const fetchImpl = window.fetch.bind(window);
    window.fetch = (input, config) => {
      if (input !== "/api/chat" || config?.method !== "POST") return fetchImpl(input, config);
      const signal = config.signal;
      const body = new ReadableStream<Uint8Array>({
        start(controller) {
          function abort() {
            request.aborted = true;
            controller.error(new DOMException("The operation was aborted.", "AbortError"));
          }
          const request: MockRequest = {
            payload: JSON.parse(String(config.body)),
            aborted: false,
            push: (chunk) => controller.enqueue(new TextEncoder().encode(chunk)),
            close() {
              signal?.removeEventListener("abort", abort);
              controller.close();
            },
          };
          requests.push(request);
          signal?.addEventListener("abort", abort, { once: true });
        },
      });
      return Promise.resolve(new Response(body, { headers: { "Content-Type": "application/x-ndjson" } }));
    };
  });
}

async function stream(page: Page, index: number, chunk: string, close = false) {
  await page.evaluate(({ index, chunk, close }) => {
    const request = window.mockChatRequests[index];
    if (chunk) request.push(chunk);
    if (close) request.close();
  }, { index, chunk, close });
}

const captured = (page: Page) => page.evaluate(() => window.mockChatRequests.map(({ payload, aborted }) => ({ payload, aborted })));

test("selects approved models without generating and reports the model that actually answers", async ({ page }) => {
  await installStreamMock(page);
  await page.goto("/");
  const picker = modelPicker(page);
  const chat = assistant(page);
  const transcript = history(page);
  await expect(picker).toBeEnabled();
  await expect(picker).toHaveValue("");
  expect(await captured(page)).toEqual([]);

  await picker.press("ArrowDown");
  await expect(picker).toHaveValue(preferred.id);
  expect(await captured(page)).toEqual([]);

  const message = "What has Philip built?";
  await send(page, message);
  await expect(picker).toBeDisabled();
  expect((await captured(page))[0].payload).toEqual({ message, history: [], model: preferred.id });
  await expect(transcript.getByText(/^Model:/)).toHaveCount(0);

  const answer = "He built web apps.";
  await stream(page, 0, encode({ type: "delta", text: answer, model: alternate }));
  await expect(transcript.getByText(`Model: ${alternate.label} (fallback)`, { exact: true })).toBeVisible();
  await expect(transcript.getByText(`Model: ${preferred.label}`, { exact: true })).toHaveCount(0);
  await stream(page, 0, encode({ type: "done", sources: [] }), true);
  await expect(picker).toBeEnabled();
  await expect(picker).toHaveValue(preferred.id);
  await expect(transcript.getByRole("list", { name: "Sources" })).toHaveCount(0);

  const identityQuestion = "Hvilken model er du?";
  await send(page, identityQuestion);
  await expect(picker).toBeDisabled();
  expect((await captured(page))[1].payload).toEqual({ message: identityQuestion, history: [], model: preferred.id, lastModel: alternate.id });
  const identityAnswer = `Det seneste AI-svar kom fra ${alternate.label}. Du har valgt ${preferred.label}.`;
  await stream(page, 1, encode({ type: "delta", text: identityAnswer }, { type: "done", sources: [] }), true);
  await expect(transcript.getByText(identityAnswer, { exact: true })).toBeVisible();
  await expect(picker).toBeEnabled();

  const next = "Where can I see his projects?";
  const completeHistory: ChatMessage[] = [
    { role: "user", content: message },
    { role: "assistant", content: answer },
  ];
  await send(page, next);
  await expect(picker).toBeDisabled();
  expect((await captured(page))[2].payload).toEqual({ message: next, history: completeHistory, model: preferred.id });
  await stream(page, 2, encode({ type: "error", code: "unavailable" }), true);
  await expect(picker).toBeEnabled();
  await picker.selectOption(alternate.id);
  expect(await captured(page)).toHaveLength(3);
  await chat.getByRole("button", { name: "Retry" }).click();
  await expect(picker).toBeDisabled();
  expect((await captured(page))[3].payload).toEqual({ message: next, history: completeHistory, model: alternate.id });
  await stream(page, 3, encode(
    { type: "delta", text: "See the projects page.", model: alternate },
    { type: "done", sources: [] },
  ), true);
  await expect(transcript.getByText(`Model: ${alternate.label}`, { exact: true })).toBeVisible();
  await chat.getByRole("button", { name: "Clear conversation" }).click();
  await expect(transcript).toHaveCount(0);
  await expect(picker).toHaveValue(alternate.id);
});

test("streams text and approved sources, stops, recovers in place, clears, and aborts on navigation", async ({ page }) => {
  await installStreamMock(page);
  await page.goto("/");
  const chat = assistant(page);
  const transcript = history(page);
  const input = question(page);
  await input.fill("What has Philip built?");
  await input.press("Shift+Enter");
  await input.press("KeyP");
  await expect(input).toHaveValue("What has Philip built?\np");
  await input.press("Enter");
  await expect(chat.getByRole("status")).toHaveText("Getting an answer…");
  const firstFrame = encode({ type: "delta", text: "He built " });
  await stream(page, 0, firstFrame.slice(0, 9));
  await stream(page, 0, firstFrame.slice(9));
  await expect(transcript.getByText("He built", { exact: true })).toBeVisible();
  await expect(chat.getByRole("button", { name: "Stop" })).toBeVisible();
  const fragment = "<strong>web apps</strong>. https://example.invalid";
  await stream(page, 0, encode(
    { type: "delta", text: fragment },
    { type: "done", sources: [
      { id: "projects", label: "Portfolio projects", href: PORTFOLIO_LINKS.projects },
      { id: "untrusted", label: "Untrusted reference", href: "//example.invalid" },
    ] },
  ), true);
  await expect(transcript.getByText(`He built ${fragment}`, { exact: true })).toBeVisible();
  await expect(transcript.getByRole("link", { name: "Portfolio projects" })).toHaveAttribute("href", PORTFOLIO_LINKS.projects);
  await expect(transcript.getByRole("link")).toHaveCount(1);
  await expect(transcript.locator("strong")).toHaveCount(0);

  await send(page, "Tell me about Philip's testing experience.");
  await expect(chat.getByRole("status")).toHaveText("Getting an answer…");
  await stream(page, 1, encode({ type: "delta", text: "A partial answer" }));
  await expect(transcript.getByText("A partial answer", { exact: true })).toBeVisible();
  await chat.getByRole("button", { name: "Stop" }).click();
  await expect(chat.getByRole("status")).toHaveText("Generation stopped.");
  expect((await captured(page))[1].aborted).toBe(true);

  const retriedQuestion = "Hvad studerer Philip?";
  await send(page, retriedQuestion);
  await expect(chat.getByRole("status")).toHaveText("Getting an answer…");
  await stream(page, 2, encode({ type: "delta", text: "Stream cut short" }), true);
  await expect(chat.getByRole("alert")).toContainText("The answer was interrupted");
  await expect(transcript.getByText("Stream cut short", { exact: true })).toBeVisible();
  const completeHistory: ChatMessage[] = [
    { role: "user", content: "What has Philip built?\np" },
    { role: "assistant", content: `He built ${fragment}` },
  ];
  expect((await captured(page))[2].payload).toEqual({ message: retriedQuestion, history: completeHistory });
  await chat.getByRole("button", { name: "Retry" }).click();
  await expect(chat.getByRole("status")).toHaveText("Getting an answer…");
  expect((await captured(page))[3].payload).toEqual({ message: retriedQuestion, history: completeHistory });
  await expect(transcript.getByText(retriedQuestion, { exact: true })).toHaveCount(1);
  await expect(transcript.getByText("Stream cut short", { exact: true })).toHaveCount(0);
  await stream(page, 3, encode(
    { type: "delta", text: "Han studerer softwareudvikling.\n- Det er en top-up bachelor.\n- Studiet er i gang.\n\nSe uddannelsessiden for mere." },
    { type: "done", sources: [{ id: "education", label: "Education", href: "/education" }] },
  ), true);
  await expect(transcript.getByText("Han studerer softwareudvikling.", { exact: true })).toBeVisible();
  await expect(transcript.getByText("- Det er en top-up bachelor.", { exact: true })).toBeVisible();
  await expect(transcript.getByText("- Studiet er i gang.", { exact: true })).toBeVisible();
  await expect(transcript.getByText("Se uddannelsessiden for mere.", { exact: true })).toBeVisible();
  await expect(transcript.getByRole("list", { name: "Sources" }).getByRole("link", { name: "Education" })).toHaveAttribute("href", "/education");
  await expect(transcript.getByText("A partial answer", { exact: true })).toBeVisible();

  await send(page, "Where is the CV?");
  await expect(chat.getByRole("status")).toHaveText("Getting an answer…");
  await chat.getByRole("button", { name: "Clear conversation" }).click();
  await expect(transcript).toHaveCount(0);
  expect((await captured(page))[4].aborted).toBe(true);
  await expect(input).toHaveValue("");
  await send(page, "Which projects has Philip built?");
  await expect(chat.getByRole("status")).toHaveText("Getting an answer…");
  expect((await captured(page))[5].payload.history).toEqual([]);
  await page.getByRole("link", { name: "See my projects" }).click();
  await expect(page).toHaveURL(/\/projects$/);
  await expect.poll(async () => (await captured(page))[5]?.aborted).toBe(true);
});

test("reveals fast bursts progressively and stops queued text without losing the visible answer", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await installStreamMock(page);
  await page.goto("/");
  const now = new Date();
  await page.clock.install({ time: now });
  await page.clock.pauseAt(new Date(now.getTime() + 1000));

  const chat = assistant(page);
  const transcript = history(page);
  const text = "Philip has worked with C# and .NET at Fellowmind. He also uses React and Next.js to build web apps and has published projects and examples on his portfolio.";
  const chunk = { type: "delta", text } as const;
  const done: ChatEvent = { type: "done", sources: [{ id: "work", label: "Work experience", href: "/work" }] };
  const answer = transcript.getByText(/^Philip has worked/).last();
  const link = transcript.getByRole("link", { name: "Work experience" });

  await send(page, "What is Philip’s experience with .NET?");
  await expect(chat.getByRole("status")).toHaveText("Getting an answer…");
  await stream(page, 0, encode(chunk, done), true);
  await page.clock.runFor(96);
  await expect(answer).toBeVisible();
  await expect(answer).not.toHaveText(text);
  await expect(link).toHaveCount(0);
  await page.clock.runFor(500);
  await expect(answer).toHaveText(text);
  await expect(link).toHaveAttribute("href", "/work");

  await send(page, "What is Philip’s work background?");
  await expect(chat.getByRole("status")).toHaveText("Getting an answer…");
  await stream(page, 1, encode(chunk));
  await page.clock.runFor(96);
  await expect(answer).not.toHaveText(text);
  const partial = await answer.textContent();
  await chat.getByRole("button", { name: "Stop" }).press("Enter");
  await page.clock.runFor(500);
  await expect(chat.getByRole("status")).toHaveText("Generation stopped.");
  expect(await answer.textContent()).toBe(partial);
  expect((await captured(page))[1].aborted).toBe(true);

  await page.emulateMedia({ reducedMotion: "reduce" });
  await send(page, "What work experience does Philip have?");
  await expect(chat.getByRole("status")).toHaveText("Getting an answer…");
  await stream(page, 2, encode(chunk, { type: "done", sources: [] }), true);
  await expect(chat.getByRole("status")).toHaveText("Answer ready in the conversation.");
  await expect(answer).toHaveText(text);
});

test("retains only the newest complete question-and-answer pairs in sent history", async ({ page, baseURL }) => {
  const requests: Payload[] = [];
  await page.route(new URL("/api/chat", baseURL).href, (route) => {
    if (route.request().method() !== "POST") return route.fallback();
    const payload: Payload = route.request().postDataJSON();
    requests.push(payload);
    return route.fulfill({
      contentType: "application/x-ndjson",
      body: encode({ type: "delta", text: `Answer to ${payload.message}` }, { type: "done", sources: [] }),
    });
  });
  await page.goto("/");
  const maxPairs = Math.floor(CHAT_LIMITS.history / 2);
  const count = maxPairs + 2;
  for (let index = 0; index < count; index += 1) {
    await send(page, `Question #${index}`);
    await expect(history(page).getByText(`Answer to Question #${index}`, { exact: true })).toBeVisible();
    await expect(assistant(page).getByRole("status")).toHaveText("Answer ready in the conversation.");
  }
  const finalHistory = requests.at(-1)?.history;
  const expectedHistory: ChatMessage[] = [];
  for (let index = count - 1 - maxPairs; index < count - 1; index += 1) {
    expectedHistory.push({ role: "user", content: `Question #${index}` }, { role: "assistant", content: `Answer to Question #${index}` });
  }
  expect(finalHistory).toEqual(expectedHistory);
  await expect(history(page).getByRole("listitem")).toHaveCount(maxPairs);
  await expect(history(page).getByText("Question #0", { exact: true })).toHaveCount(0);
});
