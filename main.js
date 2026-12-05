// BastionBrief landing page: footer year + free-edition signup form.
(function () {
  "use strict";

  var year = document.getElementById("year");
  if (year) year.textContent = String(new Date().getFullYear());

  var form = document.getElementById("signup");
  if (!form) return;

  var input = form.querySelector("input[type=email]");
  var button = form.querySelector("button[type=submit]");
  var msg = document.getElementById("signup-msg");
  var buttonLabel = button.textContent;
  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  function show(state, text) {
    msg.dataset.state = state;
    msg.textContent = text;
  }

  input.addEventListener("input", function () {
    if (input.getAttribute("aria-invalid") === "true" && EMAIL_RE.test(input.value.trim())) {
      input.removeAttribute("aria-invalid");
      show("", "");
    }
  });

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    var email = input.value.trim();

    if (!EMAIL_RE.test(email)) {
      input.setAttribute("aria-invalid", "true");
      show("error", email ? "Please enter a valid email address, like name@example.com." : "Please enter your email address.");
      input.focus();
      return;
    }

    var endpoint = form.dataset.endpoint;

    // No newsletter service connected yet: fall back to an email request.
    if (!endpoint) {
      window.location.href =
        "mailto:hello@bastionbrief.com?subject=" + encodeURIComponent("Subscribe me to the free BastionBrief") +
        "&body=" + encodeURIComponent("Please add " + email + " to the free monthly BastionBrief.");
      show("success", "Your email app should open with a subscribe request. Just hit send.");
      return;
    }

    // Buttondown: its subscribe endpoint must receive a normal form post (not fetch),
    // so submit the form natively to a new tab where Buttondown confirms the signup.
    if (/^https:\/\/buttondown\.com\//.test(endpoint)) {
      form.action = endpoint;
      form.method = "post";
      form.target = "_blank";
      input.name = "email";
      HTMLFormElement.prototype.submit.call(form);
      show("success", "Almost done: check your inbox to confirm your subscription.");
      return;
    }

    button.disabled = true;
    button.textContent = "Subscribing…";
    show("", "");

    fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Accept": "application/json" },
      body: JSON.stringify({ email: email })
    })
      .then(function (res) {
        if (!res.ok) throw new Error("HTTP " + res.status);
        form.reset();
        show("success", "You're subscribed. Check your inbox to confirm.");
      })
      .catch(function () {
        show("error", "Something went wrong. Please try again, or email hello@bastionbrief.com.");
      })
      .finally(function () {
        button.disabled = false;
        button.textContent = buttonLabel;
      });
  });
})();
