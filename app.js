const tickets = [
  {
    id: "T-1048",
    customer: "Maya Chen",
    company: "Northstar Fitness",
    subject: "Subscription renewal charged twice",
    priority: "high",
    sentiment: "negative",
    status: "Open",
    sla: "41m left",
    messages: [
      { role: "customer", author: "Maya Chen", time: "9:14 AM", text: "I was charged twice for our annual renewal this morning. This is the second billing issue we have had this quarter." },
      { role: "agent", author: "Riley", time: "9:19 AM", text: "Thanks for flagging this, Maya. I am checking the billing event and renewal invoice now." },
      { role: "customer", author: "Maya Chen", time: "9:26 AM", text: "Please reverse the duplicate today. Finance is asking for confirmation before close of business." }
    ],
    tags: ["billing", "refund", "renewal"],
    plan: "Business"
  },
  {
    id: "T-1052",
    customer: "Owen Parker",
    company: "FieldKit",
    subject: "Shipment tracking is not updating",
    priority: "medium",
    sentiment: "mixed",
    status: "Open",
    sla: "3h 12m left",
    messages: [
      { role: "customer", author: "Owen Parker", time: "10:02 AM", text: "The tracking link for order FK-88219 has not updated in two days. Can someone verify where it is?" },
      { role: "agent", author: "Riley", time: "10:07 AM", text: "I can take a look. Was the order expected this week?" }
    ],
    tags: ["shipping", "tracking"],
    plan: "Starter"
  },
  {
    id: "T-1057",
    customer: "Priya Shah",
    company: "BrightLegal",
    subject: "Need SSO setup steps for new workspace",
    priority: "low",
    sentiment: "positive",
    status: "Open",
    sla: "8h 04m left",
    messages: [
      { role: "customer", author: "Priya Shah", time: "10:31 AM", text: "We are launching a new workspace next week. Could you send the SAML SSO setup steps and tell us who should be admin?" }
    ],
    tags: ["sso", "setup", "enterprise"],
    plan: "Enterprise"
  }
];

const knowledgeBase = [
  {
    tags: ["billing", "refund", "renewal"],
    title: "Duplicate renewal charge",
    text: "Verify the payment processor event ID, void the unsettled duplicate or issue a refund, then send receipt confirmation within the same business day."
  },
  {
    tags: ["shipping", "tracking"],
    title: "Stalled carrier tracking",
    text: "Check fulfillment status, ask warehouse to confirm scan events, and offer replacement shipment if no movement appears after 72 hours."
  },
  {
    tags: ["sso", "setup", "enterprise"],
    title: "SAML SSO onboarding",
    text: "Customer admin creates the SAML app, maps email and name attributes, uploads IdP metadata, then tests login with a non-owner account."
  },
  {
    tags: ["pricing", "plan"],
    title: "Plan upgrade guidance",
    text: "Confirm required seats, data retention needs, and integrations before recommending Business or Enterprise."
  }
];

let activeTicketId = tickets[0].id;

const ticketList = document.querySelector("#ticketList");
const ticketSearch = document.querySelector("#ticketSearch");
const ticketTitle = document.querySelector("#ticketTitle");
const priorityBadge = document.querySelector("#priorityBadge");
const sentimentBadge = document.querySelector("#sentimentBadge");
const conversation = document.querySelector("#conversation");
const summaryText = document.querySelector("#summaryText");
const actionList = document.querySelector("#actionList");
const knowledgeList = document.querySelector("#knowledgeList");
const agentReply = document.querySelector("#agentReply");
const draftButton = document.querySelector("#draftButton");
const toneButton = document.querySelector("#toneButton");
const replyForm = document.querySelector("#replyForm");
const assistantForm = document.querySelector("#assistantForm");
const assistantQuestion = document.querySelector("#assistantQuestion");
const assistantAnswer = document.querySelector("#assistantAnswer");
const resolveButton = document.querySelector("#resolveButton");
const refreshSummary = document.querySelector("#refreshSummary");

function activeTicket() {
  return tickets.find((ticket) => ticket.id === activeTicketId) || tickets[0];
}

function formatLabel(value) {
  return value.slice(0, 1).toUpperCase() + value.slice(1);
}

function matchingArticles(ticket) {
  return knowledgeBase
    .map((article) => ({
      ...article,
      score: article.tags.filter((tag) => ticket.tags.includes(tag)).length
    }))
    .filter((article) => article.score > 0)
    .sort((a, b) => b.score - a.score);
}

function generateSummary(ticket) {
  const latestCustomerMessage = [...ticket.messages].reverse().find((message) => message.role === "customer");
  const focus = matchingArticles(ticket)[0]?.title.toLowerCase() || "support request";
  return `${ticket.customer} from ${ticket.company} needs help with ${focus}. The ticket is ${ticket.priority} priority with ${ticket.sla} before SLA breach. Latest customer note: "${latestCustomerMessage.text}"`;
}

function draftReply(ticket) {
  const article = matchingArticles(ticket)[0];
  const opening = ticket.sentiment === "negative"
    ? `Hi ${ticket.customer.split(" ")[0]}, I am sorry this has been frustrating.`
    : `Hi ${ticket.customer.split(" ")[0]}, thanks for reaching out.`;

  if (!article) {
    return `${opening}\n\nI am reviewing the account details now and will send you a clear next step shortly.\n\nBest,\nRiley`;
  }

  if (ticket.tags.includes("billing")) {
    return `${opening}\n\nI found the duplicate renewal concern and I am checking the processor event ID now. If the second charge has settled, I will issue the refund today and send confirmation for your finance team.\n\nBest,\nRiley`;
  }

  if (ticket.tags.includes("shipping")) {
    return `${opening}\n\nI am checking fulfillment and carrier scan events for this order. If there is still no movement after the carrier review, I can arrange a replacement shipment or another resolution.\n\nBest,\nRiley`;
  }

  if (ticket.tags.includes("sso")) {
    return `${opening}\n\nFor SAML SSO, your workspace admin should create the SAML app, map email and name attributes, upload the IdP metadata, and test with a non-owner account. I can stay with you through setup if useful.\n\nBest,\nRiley`;
  }

  return `${opening}\n\nBased on our help center, the best next step is: ${article.text}\n\nBest,\nRiley`;
}

function recommendedActions(ticket) {
  const actions = [];

  if (ticket.priority === "high") {
    actions.push({ title: "Escalate to specialist", detail: "Bring in billing or account operations before SLA risk increases.", fill: "Escalated to the specialist queue for priority review." });
  }

  if (ticket.sentiment === "negative") {
    actions.push({ title: "Acknowledge impact", detail: "Start with ownership and a concrete timeline.", fill: "I understand the urgency and will keep this moving until it is resolved." });
  }

  if (ticket.tags.includes("refund")) {
    actions.push({ title: "Prepare refund note", detail: "Mention duplicate charge investigation and receipt confirmation.", fill: "I will confirm whether the duplicate can be voided or refunded and send the receipt as soon as it is complete." });
  }

  if (ticket.tags.includes("shipping")) {
    actions.push({ title: "Check carrier scan", detail: "Verify the warehouse handoff and latest carrier event.", fill: "I am checking the warehouse handoff and latest carrier scan so we can locate the package." });
  }

  if (ticket.tags.includes("sso")) {
    actions.push({ title: "Send setup checklist", detail: "Give admin role, metadata, attributes, and test-login steps.", fill: "Your workspace admin can complete SAML setup by adding metadata, mapping attributes, and testing with a non-owner account." });
  }

  actions.push({ title: "Draft full reply", detail: "Generate a complete customer-ready response.", fill: draftReply(ticket) });
  return actions;
}

function answerQuestion(question, ticket) {
  const normalized = question.toLowerCase();
  const article = knowledgeBase.find((item) => {
    const searchable = `${item.title} ${item.text} ${item.tags.join(" ")}`.toLowerCase();
    return normalized.split(/\s+/).some((word) => word.length > 3 && searchable.includes(word));
  }) || matchingArticles(ticket)[0];

  if (!question.trim()) {
    return "Ask a question about this customer, the current ticket, or a support policy.";
  }

  if (normalized.includes("sentiment")) {
    return `The customer sentiment is ${ticket.sentiment}. I would use an empathetic opening and include a specific next action.`;
  }

  if (normalized.includes("sla") || normalized.includes("priority")) {
    return `This is a ${ticket.priority} priority ticket with ${ticket.sla}. Handle it before lower-risk inbox items.`;
  }

  return article
    ? `${article.title}: ${article.text}`
    : "I do not see a direct policy match yet. Ask for the missing detail, confirm the customer impact, and create a concise next step.";
}

function renderTickets() {
  const query = ticketSearch.value.trim().toLowerCase();
  const filtered = tickets.filter((ticket) => {
    const haystack = `${ticket.customer} ${ticket.company} ${ticket.subject} ${ticket.tags.join(" ")}`.toLowerCase();
    return haystack.includes(query);
  });

  ticketList.innerHTML = filtered.map((ticket) => `
    <button class="ticket-card ${ticket.id === activeTicketId ? "active" : ""}" data-ticket-id="${ticket.id}" type="button">
      <span class="ticket-row">
        <span class="ticket-name">${ticket.customer}</span>
        <span class="dot ${ticket.priority}" aria-hidden="true"></span>
      </span>
      <span class="ticket-meta">${ticket.subject}</span>
      <span class="ticket-meta">${ticket.id} · ${ticket.sla}</span>
    </button>
  `).join("");
}

function renderConversation(ticket) {
  conversation.innerHTML = ticket.messages.map((message) => `
    <article class="message ${message.role}">
      <div class="message-header">
        <span>${message.author}</span>
        <span>${message.time}</span>
      </div>
      <p>${message.text}</p>
    </article>
  `).join("");
  conversation.scrollTop = conversation.scrollHeight;
}

function renderAssistant(ticket) {
  summaryText.textContent = generateSummary(ticket);

  actionList.innerHTML = recommendedActions(ticket).map((action, index) => `
    <button class="action-button" data-action-index="${index}" type="button">
      <strong>${action.title}</strong>
      <span>${action.detail}</span>
    </button>
  `).join("");

  const articles = matchingArticles(ticket);
  knowledgeList.innerHTML = articles.map((article) => `
    <article class="knowledge-card">
      <strong>${article.title}</strong>
      <p>${article.text}</p>
    </article>
  `).join("");
}

function renderActiveTicket() {
  const ticket = activeTicket();
  ticketTitle.textContent = `${ticket.subject}`;
  priorityBadge.textContent = `${formatLabel(ticket.priority)} priority`;
  priorityBadge.className = `badge ${ticket.priority}`;
  sentimentBadge.textContent = `${formatLabel(ticket.sentiment)} sentiment`;
  sentimentBadge.className = `badge ${ticket.sentiment}`;
  agentReply.value = "";
  assistantAnswer.textContent = "";
  renderTickets();
  renderConversation(ticket);
  renderAssistant(ticket);
}

ticketList.addEventListener("click", (event) => {
  const ticketButton = event.target.closest("[data-ticket-id]");
  if (!ticketButton) return;
  activeTicketId = ticketButton.dataset.ticketId;
  renderActiveTicket();
});

ticketSearch.addEventListener("input", renderTickets);

draftButton.addEventListener("click", () => {
  agentReply.value = draftReply(activeTicket());
  agentReply.focus();
});

toneButton.addEventListener("click", () => {
  const current = agentReply.value.trim() || draftReply(activeTicket());
  agentReply.value = current
    .replace(/^Hi ([^,]+),/, "Hi $1, thanks for your patience.")
    .replace("Best,\nRiley", "I will keep you posted.\n\nBest,\nRiley");
  agentReply.focus();
});

replyForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const text = agentReply.value.trim();
  if (!text) return;
  activeTicket().messages.push({ role: "agent", author: "Riley", time: "Now", text });
  agentReply.value = "";
  renderConversation(activeTicket());
  renderAssistant(activeTicket());
});

actionList.addEventListener("click", (event) => {
  const actionButton = event.target.closest("[data-action-index]");
  if (!actionButton) return;
  const action = recommendedActions(activeTicket())[Number(actionButton.dataset.actionIndex)];
  agentReply.value = agentReply.value.trim()
    ? `${agentReply.value.trim()}\n\n${action.fill}`
    : action.fill;
  agentReply.focus();
});

assistantForm.addEventListener("submit", (event) => {
  event.preventDefault();
  assistantAnswer.textContent = answerQuestion(assistantQuestion.value, activeTicket());
});

resolveButton.addEventListener("click", () => {
  const ticket = activeTicket();
  ticket.status = "Resolved";
  ticket.messages.push({ role: "ai", author: "Assistant", time: "Now", text: "Ticket marked resolved. Suggested follow-up: send confirmation and monitor for customer reply." });
  renderConversation(ticket);
  renderAssistant(ticket);
});

refreshSummary.addEventListener("click", () => {
  summaryText.textContent = generateSummary(activeTicket());
});

renderActiveTicket();
