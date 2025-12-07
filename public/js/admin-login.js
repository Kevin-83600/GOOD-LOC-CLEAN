const API_URL = window.location.origin.replace("/public", "");

document.getElementById("login-btn").addEventListener("click", async () => {
  const password = document.getElementById("admin-password").value;

  const res = await fetch(`${API_URL}/api/admin/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ password }),
  });

  const text = await res.text();

  console.log("Réponse brute :", text);

  let data;
  try {
    data = JSON.parse(text);
  } catch (err) {
    console.error("Erreur JSON :", err);
    document.getElementById("error-msg").style.display = "block";
    return;
  }

  if (data.success) {
    window.location.href = "/admin";
  } else {
    document.getElementById("error-msg").style.display = "block";
  }
});
