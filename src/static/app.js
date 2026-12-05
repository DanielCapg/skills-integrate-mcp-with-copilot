document.addEventListener("DOMContentLoaded", () => {
  const activitiesList = document.getElementById("activities-list");
  const activitySelect = document.getElementById("activity");
  const signupForm = document.getElementById("signup-form");
  const messageDiv = document.getElementById("message");

  function receiptStorageKey(activity) {
    return `registration-receipt:${activity}`;
  }

  function getReceipt(activity) {
    try {
      return localStorage.getItem(receiptStorageKey(activity));
    } catch (error) {
      console.error("Could not read registration receipt:", error);
      return null;
    }
  }

  function saveReceipt(activity, receipt) {
    try {
      localStorage.setItem(receiptStorageKey(activity), receipt);
      return true;
    } catch (error) {
      console.error("Could not save registration receipt:", error);
      return false;
    }
  }

  function removeReceipt(activity) {
    try {
      localStorage.removeItem(receiptStorageKey(activity));
    } catch (error) {
      console.error("Could not remove registration receipt:", error);
    }
  }

  // Function to fetch activities from API
  async function fetchActivities() {
    try {
      const response = await fetch("/activities");
      const activities = await response.json();

      // Clear loading message
      activitiesList.innerHTML = "";

      // Populate activities list
      for (const [name, details] of Object.entries(activities)) {
        const activityCard = document.createElement("div");
        activityCard.className = "activity-card";

        const spotsLeft = details.max_participants - details.participant_count;

        activityCard.innerHTML = `
          <h4>${name}</h4>
          <p>${details.description}</p>
          <p><strong>Schedule:</strong> ${details.schedule}</p>
          <p><strong>Availability:</strong> ${spotsLeft} spots left</p>
          <p>
            <strong>Registered participants:</strong> ${details.participant_count}
          </p>
        `;

        activitiesList.appendChild(activityCard);

        const receipt = getReceipt(name);
        if (receipt) {
          const registrationDetails = document.createElement("p");
          registrationDetails.textContent = "Loading your registration...";
          activityCard.appendChild(registrationDetails);

          try {
            const response = await fetch(
              `/activities/${encodeURIComponent(name)}/registration`,
              {
                headers: { Authorization: `Bearer ${receipt}` },
              }
            );
            const result = await response.json();

            if (response.ok) {
              registrationDetails.textContent = `Your registration: ${result.email}`;
              const cancelButton = document.createElement("button");
              cancelButton.className = "cancel-registration-btn";
              cancelButton.dataset.activity = name;
              cancelButton.textContent = "Cancel my registration";
              activityCard.appendChild(cancelButton);
            } else {
              registrationDetails.textContent =
                result.detail || "Could not load your registration.";
            }
          } catch (error) {
            registrationDetails.textContent =
              "Could not load your registration. Please try again.";
            console.error("Error fetching registration:", error);
          }
        }

        // Add option to select dropdown
        const option = document.createElement("option");
        option.value = name;
        option.textContent = name;
        activitySelect.appendChild(option);
      }

      // Add event listeners to cancellation buttons
      document
        .querySelectorAll(".cancel-registration-btn")
        .forEach((button) => {
          button.addEventListener("click", handleUnregister);
        });
    } catch (error) {
      activitiesList.innerHTML =
        "<p>Failed to load activities. Please try again later.</p>";
      console.error("Error fetching activities:", error);
    }
  }

  // Handle unregister functionality
  async function handleUnregister(event) {
    const button = event.target;
    const activity = button.getAttribute("data-activity");
    const receipt = getReceipt(activity);

    if (!receipt) {
      messageDiv.textContent =
        "Your registration receipt is not available in this browser.";
      messageDiv.className = "error";
      messageDiv.classList.remove("hidden");
      return;
    }

    try {
      const response = await fetch(
        `/activities/${encodeURIComponent(activity)}/unregister`,
        {
          method: "DELETE",
          headers: { Authorization: `Bearer ${receipt}` },
        }
      );

      const result = await response.json();

      if (response.ok) {
        messageDiv.textContent = result.message;
        messageDiv.className = "success";
        removeReceipt(activity);

        // Refresh activities list to show updated participants
        fetchActivities();
      } else {
        messageDiv.textContent = result.detail || "An error occurred";
        messageDiv.className = "error";
      }

      messageDiv.classList.remove("hidden");

      // Hide message after 5 seconds
      setTimeout(() => {
        messageDiv.classList.add("hidden");
      }, 5000);
    } catch (error) {
      messageDiv.textContent = "Failed to unregister. Please try again.";
      messageDiv.className = "error";
      messageDiv.classList.remove("hidden");
      console.error("Error unregistering:", error);
    }
  }

  // Handle form submission
  signupForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const email = document.getElementById("email").value;
    const activity = document.getElementById("activity").value;

    try {
      const response = await fetch(
        `/activities/${encodeURIComponent(
          activity
        )}/signup?email=${encodeURIComponent(email)}`,
        {
          method: "POST",
        }
      );

      const result = await response.json();

      if (response.ok) {
        const receiptSaved = saveReceipt(activity, result.receipt);
        messageDiv.textContent = receiptSaved
          ? result.message
          : `${result.message}. Save this cancellation receipt: ${result.receipt}`;
        messageDiv.className = "success";
        signupForm.reset();

        // Refresh activities list to show updated participants
        fetchActivities();
      } else {
        messageDiv.textContent = result.detail || "An error occurred";
        messageDiv.className = "error";
      }

      messageDiv.classList.remove("hidden");

      // Hide message after 5 seconds
      setTimeout(() => {
        messageDiv.classList.add("hidden");
      }, 5000);
    } catch (error) {
      messageDiv.textContent = "Failed to sign up. Please try again.";
      messageDiv.className = "error";
      messageDiv.classList.remove("hidden");
      console.error("Error signing up:", error);
    }
  });

  // Initialize app
  fetchActivities();
});
