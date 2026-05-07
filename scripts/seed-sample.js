(async function () {
  const server = process.env.SERVER_URL || "http://localhost:4000";
  const email = "demo+seed@example.com";
  const password = "demopassword0123456789";

  console.log("Seeding demo user...");
  try {
    const reg = await fetch(`${server}/api/auth/register`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email, password, name: "Demo Seed" }),
    });
    if (reg.status === 201) console.log("Registered demo user");
    else console.log("Register status", reg.status);
  } catch (e) {
    console.error("Register failed", e);
  }

  // Login
  console.log("Logging in...");
  const login = await fetch(`${server}/api/auth/login`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  if (!login.ok) {
    console.error("Login failed", await login.text());
    process.exit(1);
  }
  const loginJson = await login.json();
  const token = loginJson.tokens?.accessToken;
  if (!token) {
    console.error("No access token received");
    process.exit(1);
  }

  console.log("Creating sample researches...");
  const samples = [
    "Research market size for generative AI developer tools",
    "Compare top AI copilots and summarize strengths and weaknesses",
    "Find primary sources on LLM alignment techniques",
    "Survey startup ideas for AI-native productivity apps",
  ];

  for (const q of samples) {
    const res = await fetch(`${server}/api/researches?skipAgents=true`,{
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ query: q }),
    });
    if (res.ok) console.log("Created:", q);
    else console.error("Create failed", await res.text());
  }

  console.log("Seeding complete");
})();
