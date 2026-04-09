//someone just made a new offer and we're already here - call createOfferEls
socket.on("newOfferAwaiting", (offers) => {
  createOfferEls(offers);
  remoteUser.style.display = "block";
  console.log("offers :", offers);
});

socket.on("answerResponse", (offerObj) => {
  console.log("answerResponse", offerObj);
  addAnswer(offerObj);
});

socket.on("receivedIceCandidateFromServer", (iceCandidate) => {
  addNewIceCandidate(iceCandidate);
  console.log(iceCandidate);
});

// Listen for updates to the user list
socket.on("updateUserList", (users) => {
  console.log("Updated user list:", users.length, users[0].username, users);
  userList.innerHTML = ""; // Clear existing users
  userList.innerHTML = users.length;
  users.forEach((user) => {
    if (user.username !== userName) {
      if (users[0].username === user.username) {
        Swal.fire({
          title: `Request to join`,
          text: ``,
          icon: "info",
          confirmButtonText: "Okay",
          allowOutsideClick: false,
        }).then((result) => {
          if (result.isConfirmed) {
            call(user.username);
          }
        });
      }
    }
  });
});

socket.on("hangUp", () => {
  console.log("Received hang-up signal from the other user.");

  if (peerConnection) {
    peerConnection.close();
    peerConnection = null;
    console.log("Peer connection closed.");
  }

  if (remoteStream) {
    remoteStream.getTracks().forEach((track) => track.stop());
    remoteStream.srcObject = null;
    console.log("Remote audio cleared.");
    remoteUser.style.display = "none";
  }

  if (localStream) {
    localStream.getTracks().forEach((track) => track.stop());
    localStream = null;
    console.log("Local stream stopped.");
    localVideo.style.display = "none";
  }
  const duration = document.getElementById('connection-timer').innerHTML;
  const urlParams = new URLSearchParams(window.location.search);
  const bookingIdFromURL = urlParams.get("bookingId");
  console.log(bookingIdFromURL, "currentBookingId");
  

  if(!user_data.is_allowed){

    let rating = 0;  // Declare rating outside of the Swal.fire block

    Swal.fire({
        title: "Session Ended",
        html: `
            <div class="ccontainer">
                <p>Duration: ${duration}</p>
                <h1 class="h11">Feedback Rating</h1>
                <p class="pp">Please rate our service</p>
            
                <div class="arating">
                    <span class="astar" data-value="1">&#9733;</span>
                    <span class="astar" data-value="2">&#9733;</span>
                    <span class="astar" data-value="3">&#9733;</span>
                    <span class="astar" data-value="4">&#9733;</span>
                    <span class="astar" data-value="5">&#9733;</span>
                </div>
                <div class="form-section">
                    <label for="name">Your Name:</label>
                    <input class="ainput" type="text" id="name" name="name" placeholder="Enter your name">
                </div>
                <div class="aform-section">
                    <label for="feedback">Additional Feedback:</label>
                    <textarea class="atext" id="feedback-comments" name="feedback" rows="4" placeholder="Write your feedback here..."></textarea>
                </div>
            </div>
        `,
        icon: "info",
        showCancelButton: true,
        confirmButtonText: "Submit Feedback",
        cancelButtonText: "Skip",
        allowOutsideClick: false,
        didOpen: () => {
            const stars = document.querySelectorAll('.astar');
            
            stars.forEach((star, index) => {
                star.addEventListener('click', () => {
                    rating = index + 1;  // Update the rating based on the clicked star
                    // Remove 'filled' from all stars
                    stars.forEach(s => s.classList.remove('filled'));
                    
                    // Add 'filled' class to selected stars
                    for (let i = 0; i <= index; i++) {
                        stars[i].classList.add('filled');
                    }
                });
            });
        },
        preConfirm: () => {
            const name = document.getElementById("name").value;
            const comments = document.getElementById("feedback-comments").value;
    
            if (!rating || rating < 1 || rating > 5) {
                Swal.showValidationMessage("Please enter a valid rating between 1 and 5");
                return false;
            }
    
            console.log('Name: ' + name);
            console.log('Comments: ' + comments);
            console.log('Rating: ' + rating);
    
            // Return the data to be sent when confirmed
            return { rating, name, comments };
        }
    }).then((result) => {
      if (result.isConfirmed) {
        const { rating, name, comments } = result.value;
      
        // Construct the payload for the REST API
        const payload = {
          post_id: bookingIdFromURL, // replace with your actual post ID or make it dynamic
          rating: rating,
          comments: comments,
          duration: duration,
          name: name
        };
      
        fetch('/wp-json/custom/v1/save-meta/', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(payload)
        })
          .then(res => res.json())
          .then(data => {
            console.log('API response:', data);
            window.location.href = "/upcoming-sessions/";
          })
          .catch(error => {
            console.error('Error saving feedback:', error);
            alert('Something went wrong while submitting your feedback.');
      
            // Optional fallback redirect
            window.location.href = "/upcoming-sessions/";
          });
      }
      else {
        window.location.href = "/upcoming-sessions/";
      }
    });
    const stars = document.querySelectorAll('.astar');



  } else {
    Swal.fire({
      title: "Session Ended",
      text: "The call has been disconnected.",
      icon: "info",
      confirmButtonText: "Ok",
      allowOutsideClick: false,
    }).then((result) => {
      if (result.isConfirmed) {
        window.location.href = "/sessions/";
      }
    });
  }
  
});

socket.on("roomCreated", (roomId, bookingId) => {
  // document.getElementById("currentRoomId").innerText = roomId;
  console.log("roomId: ", roomId.roomId);
  console.log("bookingId: ", roomId.bookingId);
  
  currentRoomId = roomId.roomId;
  currentBookingId = roomId.bookingId;
  // Swal.fire("Room Created", `Share this Room ID: ${roomId}`, "success");
  window.history.pushState({}, "", `?roomId=${roomId.roomId}&bookingId=${roomId.bookingId}`);
});

socket.on("receiveMessage", ({ senderId, message }) => {
  const cardBody = document.querySelector(".bottom-chat");

  if (!cardBody) {
    console.error("Error: .card-body container not found!");
    return;
  }

  // Create the remote chat item container
  const remoteChatItem = document.createElement("div");
  remoteChatItem.classList.add("remote-chat-item");

  // Create the chat box that holds the message
  const chatBox = document.createElement("div");
  chatBox.classList.add("chat-box");
  chatBox.textContent = message; // Set received message text

  // Append chatBox inside remoteChatItem
  remoteChatItem.appendChild(chatBox);

  // Append remoteChatItem inside card-body
  cardBody.appendChild(remoteChatItem);

  const cardBodyScroll = document.querySelector(".card-body");
  cardBodyScroll.scrollTop = cardBodyScroll.scrollHeight;
});

socket.on("remoteCameraStatus", ({ isCamOff, userId }) => {
  console.log(`Remote camera is off: ${isCamOff}, User: ${userId}`);

  if (isCamOff) {
    remoteUser.style.display = "block"; // Show username
  } else {
    remoteUser.style.display = "none"; // Hide username
  }
});


function createOfferEls(offers) {
  if (offers.length === 0) return; // No offers to display

  const offer = offers[0]; // Since we reset offers, only one exists
  console.log(offer);

  // Show SweetAlert popup
  Swal.fire({
    title: `Incoming Request`,
    text: `${offer.offererDisplayName} is requesting to join the room. Do you want to allow them in?`,
    icon: "info",
    showCancelButton: true,
    confirmButtonText: "Allow",
    cancelButtonText: "Deny",
  }).then((result) => {
    if (result.isConfirmed) {
      document.querySelector("#remote-username").innerHTML =
        offer.offererDisplayName;
      offer.answererDisplayName = displayName;
      console.log("Answering offer:", offer);
      
      // answerOffer(offer); // Call the function to answer the offer
      answerOffer(offer).then(() => {
        startConnectionTimer(); // Start timer after successful connection
      });

    } else {
      console.log("Call declined.");
    }
  });
}

socket.on("joinedRoom", (data) => {
  console.log("Successfully joined room:", data);
});

socket.on(
  "receiveMessageWithFile",
  ({ fileName, fileType, fileSize, fileData, message, senderId }) => {
    if (senderId === socket.id) return;
    console.log("📥 Received file:", fileName, "Type:", fileType);

    const cardBody = document.querySelector(".bottom-chat");

    if (!cardBody) {
      console.error("Error: .card-body container not found!");
      return;
    }

    // Create the remote chat item container
    const remoteChatItem = document.createElement("div");
    remoteChatItem.classList.add("remote-chat-item");

    // Create the chat box that holds the image/PDF
    const chatBox = document.createElement("div");
    chatBox.classList.add("chat-box");

    const sizeInMB = fileSize / (1024 * 1024);

    if (fileType.startsWith("image/")) {
      // If the received file is an image, display it
      const imageElement = document.createElement("img");
      imageElement.src = fileData;
      imageElement.alt = fileName;
      imageElement.style.maxWidth = "200px"; // Adjust size if needed
      imageElement.style.borderRadius = "5px";
      imageElement.style.display = "block";

      chatBox.appendChild(imageElement);
    } else if (fileType === "application/pdf") {
      // If it's a PDF, show a static PDF icon with a download link
      const pdfContainer = document.createElement("div");
      pdfContainer.classList.add("pdf-container");
      pdfContainer.style.display = "flex";
      pdfContainer.style.alignItems = "center";
      pdfContainer.style.gap = "10px";
      pdfContainer.classList.add("pdf-container");

      // Static PDF icon
      const pdfIcon = document.createElement("i");
      pdfIcon.classList.add("bi", "bi-file-earmark-pdf-fill");
      pdfIcon.style.fontSize = "24px"; // Adjust size if needed
      pdfIcon.style.color = "red"; // Set color to red

      const fileNameWithSize =
        fileName +
        " (" +
        (sizeInMB < 1
          ? (fileSize / 1024).toFixed(2) + " KB"
          : sizeInMB.toFixed(2) + " MB") +
        ")";
      const pdfName = document.createElement("p");
      pdfName.textContent = fileNameWithSize;
      pdfName.style.fontSize = "14px";

      // Download link
      const downloadLink = document.createElement("a");
      downloadLink.classList.add("download-icon");
      downloadLink.href = fileData;
      downloadLink.download = fileName;
      downloadLink.innerHTML = `<i class="bi bi-download"></i>`;
      downloadLink.style.textDecoration = "none";
      downloadLink.style.color = "#fff";
      downloadLink.style.backgroundColor = "#292929";
      downloadLink.style.border = "#292929";

      pdfContainer.appendChild(pdfIcon);
      pdfContainer.appendChild(pdfName);
      pdfContainer.appendChild(downloadLink);
      chatBox.appendChild(pdfContainer);
    }

    // Append chatBox inside remoteChatItem
    remoteChatItem.appendChild(chatBox);

    // Append remoteChatItem inside card-body
    cardBody.appendChild(remoteChatItem);

    const remoteChatTextItem = document.createElement("div");
    remoteChatTextItem.classList.add("remote-chat-item");

    // Create the chat box that holds the message
    const chatTextBox = document.createElement("div");
    chatTextBox.classList.add("chat-box");
    chatTextBox.textContent = message; // Set received message text

    // Append chatBox inside localChatItem
    remoteChatTextItem.appendChild(chatTextBox);

    // Append localChatItem inside card-body
    cardBody.appendChild(remoteChatTextItem);

    // Auto-scroll to the bottom
    const cardBodyScroll = document.querySelector(".card-body");
    cardBodyScroll.scrollTop = cardBodyScroll.scrollHeight;
  }
);

socket.on("fileRejected", ({ message }) => {
  Swal.fire(message, "", "error");
});

socket.on(
  "receiveFile",
  ({ fileName, fileType, fileSize, fileData, senderId }) => {
    if (senderId === socket.id) return;
    console.log("📥 Received file:", fileName, "Type:", fileType);

    const cardBody = document.querySelector(".bottom-chat");

    if (!cardBody) {
      console.error("Error: .card-body container not found!");
      return;
    }

    // Create the remote chat item container
    const remoteChatItem = document.createElement("div");
    remoteChatItem.classList.add("remote-chat-item");

    // Create the chat box that holds the image/PDF
    const chatBox = document.createElement("div");
    chatBox.classList.add("chat-box");

    const sizeInMB = fileSize / (1024 * 1024);

    if (fileType.startsWith("image/")) {
      // If the received file is an image, display it
      const imageElement = document.createElement("img");
      imageElement.src = fileData;
      imageElement.alt = fileName;
      imageElement.style.maxWidth = "200px"; // Adjust size if needed
      imageElement.style.borderRadius = "5px";
      imageElement.style.display = "block";

      chatBox.appendChild(imageElement);
    } else if (fileType === "application/pdf") {
      // If it's a PDF, show a static PDF icon with a download link
      const pdfContainer = document.createElement("div");
      pdfContainer.style.display = "flex";
      pdfContainer.style.alignItems = "center";
      pdfContainer.style.gap = "10px";
      pdfContainer.classList.add("pdf-container");

      // Static PDF icon
      const pdfIcon = document.createElement("i");
      pdfIcon.classList.add("bi", "bi-file-earmark-pdf-fill");
      pdfIcon.style.fontSize = "24px"; // Adjust size if needed
      pdfIcon.style.color = "red"; // Set color to red

      const fileNameWithSize =
        fileName +
        " (" +
        (sizeInMB < 1
          ? (fileSize / 1024).toFixed(2) + " KB"
          : sizeInMB.toFixed(2) + " MB") +
        ")";
      const pdfName = document.createElement("p");
      pdfName.textContent = fileNameWithSize;
      pdfName.style.fontSize = "14px";

      // Download link
      const downloadLink = document.createElement("a");
      downloadLink.classList.add("download-icon");
      downloadLink.href = fileData;
      downloadLink.download = fileName;
      downloadLink.innerHTML = `<i class="bi bi-download"></i>`;
      downloadLink.style.textDecoration = "none";
      downloadLink.style.color = "#fff";
      downloadLink.style.backgroundColor = "#292929";
      downloadLink.style.border = "#292929";

      pdfContainer.appendChild(pdfIcon);
      pdfContainer.appendChild(pdfName);
      pdfContainer.appendChild(downloadLink);
      chatBox.appendChild(pdfContainer);
    }

    // Append chatBox inside remoteChatItem
    remoteChatItem.appendChild(chatBox);

    // Append remoteChatItem inside card-body
    cardBody.appendChild(remoteChatItem);

    // Auto-scroll to the bottom
    const cardBodyScroll = document.querySelector(".card-body");
    cardBodyScroll.scrollTop = cardBodyScroll.scrollHeight;
  }
);
