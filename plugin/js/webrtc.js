if (typeof user_data !== "undefined") {
  if (user_data.is_allowed) {
    console.log("User is allowed");
    // You can perform actions if the user is allowed
  } else {
    console.log("User is not allowed");
    // Handle actions for when the user is not allowed
  }
} else {
  console.log("No user data available.");
}

let currentRoomId;
let currentBookingId;
const userName = "User-" + Math.floor(Math.random() * 100000);
const password = "your password";
const displayName = user_data.user_name ? user_data.user_name : userName;

console.log("displayName ", displayName);

const mobileCloseChatButton = document.getElementById("close-chat-button");
const mobileChatButton = document.getElementById("mobile-view-chat");

mobileCloseChatButton.addEventListener("click", function (event) {
  document.querySelector('.chat-container').style.display = 'none';
});
mobileChatButton.addEventListener("click", function (event) {
  document.querySelector('.chat-container').style.display = 'block';
});

document.querySelector("#local-username").innerHTML = displayName;

function scrollToBottom() {
  const cardBody = document.querySelector(".card-body");
  if (cardBody) {
    cardBody.scrollTop = cardBody.scrollHeight;
  }
}

const fileInput = document.getElementById("file");
const sendButton = document.getElementById("send-message-btn");

document.getElementById("file").addEventListener("change", (event) => {
  console.log("File selected:", fileInput.files[0]);
  const existingContainer = document.querySelector(".file-selector");
  if (existingContainer) {
    existingContainer.remove();
  }
  const fileViewContainer = document.createElement("div");
  fileViewContainer.classList.add("file-selector");
  const fileViewInnerContainer = document.createElement("div");
  fileViewInnerContainer.classList.add("file-box");
  fileViewContainer.appendChild(fileViewInnerContainer);
  const cardBodyContainer = document.querySelector(".card-body");
  cardBodyContainer.insertAdjacentElement("afterend", fileViewContainer);
  const file = event.target.files[0];
  const fileBox = document.querySelector(".file-box");
  const closeFileBox = document.createElement("button");
  closeFileBox.classList.add("close-file-btn");
  closeFileBox.innerHTML = '<i class="bi bi-x-circle"></i>';
  fileBox.innerHTML = "";
  console.log("file on selected file: ", file);
  const reader = new FileReader();
  reader.onload = () => {
    const fileData = reader.result;

    const imageElementView = document.createElement("img");
    if (file.type.startsWith("image/")) {
      imageElementView.src = fileData;
      imageElementView.alt = file.name;
      imageElementView.style.maxWidth = "70px";
      imageElementView.style.height = "70px";
      imageElementView.style.display = "block";
      imageElementView.style.borderRadius = "5px";
      fileBox.appendChild(imageElementView);
      fileBox.appendChild(closeFileBox);
    } else if (file.type === "application/pdf") {
      imageElementView.src =
        "https://mentorconnect.net/wp-content/uploads/2025/04/pdf-icon.png";
      imageElementView.alt = file.name;
      imageElementView.style.maxWidth = "70px";
      imageElementView.style.height = "70px";
      imageElementView.style.display = "block";
      imageElementView.style.borderRadius = "5px";
      fileBox.appendChild(imageElementView);
      fileBox.appendChild(closeFileBox);
    }
  };

  // Auto-scroll to the bottom
  scrollToBottom();
  reader.readAsDataURL(file);

  // const closeFileBoxButton = document.querySelector('.close-file-btn');

  closeFileBox.addEventListener('click', (event) => {
    console.log("Close file box clicked");
    document.querySelector('.file-selector').style.display = 'none';
    fileInput.value = '';
  });
});

function handleSubmit(event, roomIdFromURL) {
  event.preventDefault();
  const existingContainer = document.querySelector(".file-selector");
  if (existingContainer) {
    existingContainer.remove();
  }
  const textInput = document.getElementById("message-content");
  const textMessage = textInput.value.trim();
  const fileInput = document.getElementById("file");
  const file = fileInput.files[0];
  const allowedTypes = [
    "image/png",
    "image/jpeg",
    "image/jpg",
    "application/pdf",
  ];
  if (file) {
    const fileType = file.type ? file.type.trim().toLowerCase() : "";
    console.log("Detected file type:", fileType);
    console.log("Allowed types:", allowedTypes);
    if (!allowedTypes.includes(fileType)) {
      Swal.fire("Only images and PDFs are allowed!", "", "warning");

      // Reset the file input so the user can select a new valid file
      fileInput.value = null;
      return;
    }
  }

  if (textMessage && file) {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
      const fileData = reader.result;
      socket.emit("localUserMessageWithFile", {
        fileName: file.name,
        fileType: file.type,
        fileSize: file.size,
        fileData: fileData,
        message: textMessage,
        roomId: roomIdFromURL,
      });
      const sizeInMB = file.size / (1024 * 1024);

      const cardBody = document.querySelector(".bottom-chat");

      if (!cardBody) {
        console.error("Error: .card-body container not found!");
        return;
      }

      // Create the remote chat item container
      const localChatItem = document.createElement("div");
      localChatItem.classList.add("local-chat-item");

      // Create the chat box that holds the image/PDF
      const chatBox = document.createElement("div");
      chatBox.classList.add("chat-box");
      if (file.type.startsWith("image/")) {
        const imageElement = document.createElement("img");
        imageElement.src = fileData;
        imageElement.alt = file.name;
        imageElement.style.maxWidth = "200px"; // Adjust size if needed
        imageElement.style.height = "120px";
        imageElement.style.borderRadius = "5px";
        imageElement.style.display = "block";

        chatBox.appendChild(imageElement);
      } else if (file.type === "application/pdf") {
        // If it's a PDF, show a static PDF icon with a download link
        const pdfContainer = document.createElement("div");
        pdfContainer.classList.add("pdf-container");
        pdfContainer.style.display = "flex";
        pdfContainer.style.alignItems = "center";
        pdfContainer.style.gap = "10px";

        // Static PDF icon
        const pdfIcon = document.createElement("i");
        pdfIcon.classList.add("bi", "bi-file-earmark-pdf-fill");
        pdfIcon.style.fontSize = "24px"; // Adjust size if needed
        pdfIcon.style.color = "red"; // Set color to red

        const fileNameWithSize =
          file.name +
          " (" +
          (sizeInMB < 1
            ? (file.size / 1024).toFixed(2) + " KB"
            : sizeInMB.toFixed(2) + " MB") +
          ")";
        const pdfName = document.createElement("p");
        pdfName.textContent = fileNameWithSize;
        pdfName.style.fontSize = "14px";

        // Download link
        const downloadLink = document.createElement("a");
        downloadLink.classList.add("download-icon");
        downloadLink.href = fileData;
        downloadLink.download = file.name;
        downloadLink.innerHTML = `<i class="bi bi-download"></i>`;
        downloadLink.style.textDecoration = "none";
        downloadLink.style.color = "#fff";
        downloadLink.style.backgroundColor = "#103438";
        downloadLink.style.border = "#103438";

        pdfContainer.appendChild(pdfIcon);
        pdfContainer.appendChild(pdfName);
        pdfContainer.appendChild(downloadLink);
        chatBox.appendChild(pdfContainer);
      }
      localChatItem.appendChild(chatBox);

      // Append localChatItem inside card-body
      cardBody.appendChild(localChatItem);

      const localChatTextItem = document.createElement("div");
      localChatTextItem.classList.add("local-chat-item");

      // Create the chat box that holds the message
      const chatTextBox = document.createElement("div");
      chatTextBox.classList.add("chat-box");
      chatTextBox.textContent = textMessage; // Set received message text

      // Append chatBox inside localChatItem
      localChatTextItem.appendChild(chatTextBox);

      // Append localChatItem inside card-body
      cardBody.appendChild(localChatTextItem);

      // Auto-scroll to the bottom
      scrollToBottom();
    };
    console.log(
      "Sending text and file:",
      textMessage,
      file.name,
      roomIdFromURL
    );
  } else if (textMessage) {
    socket.emit("localUserMessage", {
      message: textMessage,
      roomId: roomIdFromURL,
    });
    console.log("Sending only text:", textMessage, roomIdFromURL);

    const cardBody = document.querySelector(".bottom-chat");

    if (!cardBody) {
      console.error("Error: .card-body container not found!");
      return;
    }

    // Create the remote chat item container
    const localChatItem = document.createElement("div");
    localChatItem.classList.add("local-chat-item");

    // Create the chat box that holds the message
    const chatBox = document.createElement("div");
    chatBox.classList.add("chat-box");
    chatBox.textContent = textMessage; // Set received message text

    // Append chatBox inside localChatItem
    localChatItem.appendChild(chatBox);

    // Append localChatItem inside card-body
    cardBody.appendChild(localChatItem);

    // Auto-scroll to the bottom
    scrollToBottom();
  } else if (file) {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
      const fileData = reader.result;
      socket.emit("localUserFile", {
        fileName: file.name,
        fileType: file.type,
        fileSize: file.size,
        fileData: fileData,
        roomId: roomIdFromURL,
      });
      const sizeInMB = file.size / (1024 * 1024);

      const cardBody = document.querySelector(".bottom-chat");

      if (!cardBody) {
        console.error("Error: .card-body container not found!");
        return;
      }

      // Create the remote chat item container
      const localChatItem = document.createElement("div");
      localChatItem.classList.add("local-chat-item");

      // Create the chat box that holds the image/PDF
      const chatBox = document.createElement("div");
      chatBox.classList.add("chat-box");
      if (file.type.startsWith("image/")) {
        const imageElement = document.createElement("img");
        imageElement.src = fileData;
        imageElement.alt = file.name;
        imageElement.style.maxWidth = "200px"; // Adjust size if needed
        imageElement.style.height = "120px";
        imageElement.style.borderRadius = "5px";
        imageElement.style.display = "block";

        chatBox.appendChild(imageElement);
      } else if (file.type === "application/pdf") {
        // If it's a PDF, show a static PDF icon with a download link
        const pdfContainer = document.createElement("div");
        pdfContainer.classList.add("pdf-container");
        pdfContainer.style.display = "flex";
        pdfContainer.style.alignItems = "center";
        pdfContainer.style.gap = "10px";

        // Static PDF icon
        const pdfIcon = document.createElement("i");
        pdfIcon.classList.add("bi", "bi-file-earmark-pdf-fill");
        pdfIcon.style.fontSize = "24px"; // Adjust size if needed
        pdfIcon.style.color = "red"; // Set color to red

        const fileNameWithSize =
          file.name +
          " (" +
          (sizeInMB < 1
            ? (file.size / 1024).toFixed(2) + " KB"
            : sizeInMB.toFixed(2) + " MB") +
          ")";
        const pdfName = document.createElement("p");
        pdfName.textContent = fileNameWithSize;
        pdfName.style.fontSize = "14px";

        // Download link
        const downloadLink = document.createElement("a");
        downloadLink.classList.add("download-icon");
        downloadLink.href = fileData;
        downloadLink.download = file.name;
        downloadLink.innerHTML = `<i class="bi bi-download"></i>`;
        downloadLink.style.textDecoration = "none";
        downloadLink.style.color = "#fff";
        downloadLink.style.backgroundColor = "#103438";
        downloadLink.style.border = "#103438";

        pdfContainer.appendChild(pdfIcon);
        pdfContainer.appendChild(pdfName);
        pdfContainer.appendChild(downloadLink);
        chatBox.appendChild(pdfContainer);
      }
      localChatItem.appendChild(chatBox);

      // Append localChatItem inside card-body
      cardBody.appendChild(localChatItem);

      // Auto-scroll to the bottom
      scrollToBottom();
    };

    console.log("Sending only file:", file.name, roomIdFromURL);
  } else {
    console.log("No text or file to submit");
  }
  document.querySelector("#message-content").value = "";
  document.querySelector("#file").value = "";
  const cardBodyScroll = document.querySelector(".card-body");
  cardBodyScroll.scrollTop = cardBodyScroll.scrollHeight;
}

// Attach event listener to send button
sendButton.addEventListener("click", function (event) {
  const urlParams = new URLSearchParams(window.location.search);
  const roomIdFromURL = urlParams.get("roomId");
  handleSubmit(event, roomIdFromURL);
});

const messageInput = document.getElementById("message-content");

messageInput.addEventListener("keydown", (event) => {
  if (event.key === "Enter" && !event.shiftKey) {
    event.preventDefault();
    const urlParams = new URLSearchParams(window.location.search);
    const roomIdFromURL = urlParams.get("roomId");
    handleSubmit(event, roomIdFromURL);
  }
});

const socket = io("wss://yourdomain", {
  transports: ["websocket", "polling"],
  auth: { userName, password },
});

const localVideoEl = document.querySelector("#local-video");
const remoteVideoEl = document.querySelector("#remote-video");

const localVideo = document.getElementById("local-username");
const remoteUser = document.querySelector("#remote-username");

const userList = document.getElementById("userList");
const messageButton = document.getElementById("send-message-btn");

let localStream; 
let remoteStream;
let peerConnection;
let didIOffer = false;

let peerConfiguration = {
  iceServers: [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "stun:stun1.l.google.com:19302" },
    {
      urls: "turn:ipaddress:port",
      username: "your username",
      credential: "your password",
    },
  ],
};

socket.emit("userJoined", userName);

//when a client initiates a call
const call = async (targetUserName) => {
  if (userName === targetUserName) {
    console.warn("Prevented self-connection.");
    return;
  }
  
  await fetchUserMedia();

  //peerConnection is all set with our STUN servers sent over
  await createPeerConnection();

  //create offer time!
  try {
    console.log("Creating offer...");
    const offer = await peerConnection.createOffer();
    console.log(offer);
    peerConnection.setLocalDescription(offer);
    didIOffer = true;
    socket.emit("newOffer", {
      newOffer: offer,
      targetUserName,
      displayName: displayName,
    }); //send offer to signalingServer
  } catch (err) {
    console.log(err);
  }
};

const answerOffer = async (offerObj) => {
  await fetchUserMedia();
  await createPeerConnection(offerObj);
  const answer = await peerConnection.createAnswer({}); //just to make the docs happy
  await peerConnection.setLocalDescription(answer); //this is CLIENT2, and CLIENT2 uses the answer as the localDesc
  console.log("Sending offerObj:", offerObj);
  console.log(answer);
  // console.log(peerConnection.signalingState) //should be have-local-pranswer because CLIENT2 has set its local desc to it's answer (but it won't be)
  //add the answer to the offerObj so the server knows which offer this is related to
  // offerObj.offererDisplayName = displayName;
  offerObj.answer = answer;
  //emit the answer to the signaling server, so it can emit to CLIENT1
  //expect a response from the server with the already existing ICE candidates
  // const offerIceCandidates = await socket.emitWithAck('newAnswer',offerObj)
  const offerIceCandidates = await new Promise((resolve, reject) => {
    socket.emit("newAnswer", offerObj, displayName, (response) => {
      if (response) resolve(response);
      else reject("No response from server");
    });
  });

  offerIceCandidates.forEach((c) => {
    peerConnection.addIceCandidate(c);
    console.log("======Added Ice Candidate======");
  });
  console.log(offerIceCandidates);
};

const addAnswer = async (offerObj) => {
  //addAnswer is called in socketListeners when an answerResponse is emitted.
  //at this point, the offer and answer have been exchanged!
  //now CLIENT1 needs to set the remote
  await peerConnection.setRemoteDescription(offerObj.answer);
  console.log("111 : ", offerObj);
  console.log("111 : ", offerObj.answererDisplayName);
  remoteUser.innerHTML = offerObj.answererDisplayName;
  remoteUser.style.display = "block";
  startConnectionTimer();
  // console.log(peerConnection.signalingState)
};

const fetchUserMedia = () => {
  return new Promise(async (resolve, reject) => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      localStream = stream;
      console.log(stream.getAudioTracks()[0].getSettings());

      // Disable mic and camera by default
      localStream.getAudioTracks().forEach((track) => (track.enabled = false));
      localStream.getVideoTracks().forEach((track) => (track.enabled = false));

      localVideoEl.srcObject = stream;
      localVideoEl.muted = true;
      resolve();
    } catch (err) {
      console.error("Error accessing camera:", err);
      reject();
    }
  });
};

const createPeerConnection = (offerObj) => {
  return new Promise(async (resolve, reject) => {
    //RTCPeerConnection is the thing that creates the connection
    //we can pass a config object, and that config object can contain stun servers
    //which will fetch us ICE candidates
    peerConnection = await new RTCPeerConnection(peerConfiguration);
    remoteStream = new MediaStream();
    if (remoteStream && remoteStream !== localStream) {
      remoteVideoEl.srcObject = remoteStream;
    }

    const existingTracks = peerConnection
      .getSenders()
      .map((sender) => sender.track);

    localStream.getTracks().forEach((track) => {
      if (!existingTracks.includes(track)) {
        peerConnection.addTrack(track, localStream);
      }
    });   

    peerConnection.addEventListener("signalingstatechange", (event) => {
      console.log(event);
      console.log(peerConnection.signalingState);
    });

    peerConnection.addEventListener("icecandidate", (e) => {
      console.log("........Ice candidate found!......");
      console.log(e);
      if (e.candidate) {
        socket.emit("sendIceCandidateToSignalingServer", {
          iceCandidate: e.candidate,
          iceUserName: userName,
          didIOffer,
        });
      }
    });

    // peerConnection.addEventListener("track", (e) => {
    //   const incomingStream = e.streams[0];
    //   if (incomingStream === localStream) {
    //     console.warn("🚨 You are receiving your own stream. This will cause loopback!");
    //     return;
    //   }
    //   console.log("Got a track from the other peer!! How excting");
    //   console.log(e);
    //   console.log("Remote tracks:", e.streams[0].getTracks());
    //   incomingStream.getTracks().forEach((track) => {
    //     // remoteStream.addTrack(track, remoteStream);
    //     remoteStream.addTrack(track, remoteStream);
    //     console.log("Here's an exciting moment... fingers cross");
    //   });
    //   remoteVideoEl.srcObject = remoteStream;
    //   remoteVideoEl.muted = true;
    // });

    peerConnection.addEventListener("track", (e) => {
      const remoteTrack = e.track;
      
      const isOwnTrack = localStream.getTracks().some(
        (t) => t.id === remoteTrack.id
      );
    
      if (isOwnTrack) {
        console.warn("🚨 You're receiving your own track! Loopback!");
        return;
      }
    
      if (!remoteStream) {
        remoteStream = new MediaStream();
      }
    
      remoteStream.addTrack(remoteTrack);
      remoteVideoEl.srcObject = remoteStream;
    });
    
    

    if (offerObj) {
      //this won't be set when called from call();
      //will be set when we call from answerOffer()
      // console.log(peerConnection.signalingState) //should be stable because no setDesc has been run yet
      await peerConnection.setRemoteDescription(offerObj.offer);
      // console.log(peerConnection.signalingState) //should be have-remote-offer, because client2 has setRemoteDesc on the offer
    }
    resolve();
  });
};

const addNewIceCandidate = (iceCandidate) => {
  peerConnection.addIceCandidate(iceCandidate);
  console.log("======Added Ice Candidate======");
};

document.getElementById("hangup").addEventListener("click", () => {
  Swal.fire({
    title: "Are you sure?",
    text: "Do you really want to leave the call?",
    icon: "warning",
    showCancelButton: true,
    confirmButtonColor: "#d33",
    cancelButtonColor: "#3085d6",
    confirmButtonText: "Yes, hang up!",
  }).then((result) => {
    if (result.isConfirmed) {
      if (peerConnection) {
        peerConnection.getSenders().forEach((sender) => {
          peerConnection.removeTrack(sender);
        });
        peerConnection.close();
        peerConnection = null;
      }

      if (localStream) {
        localStream.getTracks().forEach((track) => track.stop()); // Stop local media
        localStream = null;
        localVideo.style.display = "none";
      }

      if (remoteStream) {
        remoteStream.srcObject = null; // Clear remote audio
        remoteUser.style.display = "none";
      }

      const urlParams = new URLSearchParams(window.location.search);
      const roomIdFromURL = urlParams.get("roomId");
      console.log("currentRoomId: ", roomIdFromURL);
      socket.emit("hangUp", roomIdFromURL); // Notify the other user
      if(user_data.is_allowed){
        window.location.href = "/sessions/";
      }else {
        window.location.href = "/upcoming-sessions/";
      }
    }
  });
});


const micButton = document.getElementById("toggleMic");
const camButton = document.getElementById("toggleCam");

const micIcon = micButton.querySelector("i");
const camIcon = camButton.querySelector("i");

let isMicMuted = true;
let isCamOff = true;

// Toggle Mic
micButton.addEventListener("click", () => {
  if (localStream) {
    localStream.getAudioTracks().forEach((track) => {
      track.enabled = !track.enabled;
    });

    isMicMuted = !isMicMuted;
    micIcon.className = isMicMuted
      ? "bi bi-mic-mute-fill" // Show mic OFF icon
      : "bi bi-mic-fill";
  }
});

// Toggle Camera
camButton.addEventListener("click", () => {
  if (localStream) {
    localStream.getVideoTracks().forEach((track) => {
      track.enabled = !track.enabled;
    });

    isCamOff = !isCamOff;
    camIcon.className = isCamOff
      ? "bi bi-camera-video-off-fill" // Show camera OFF icon
      : "bi bi-camera-video-fill"; // Show camera ON icon

    if (isCamOff) {
      localVideo.style.display = "block";
    } else {
      localVideo.style.display = "none";
    }
    socket.emit("isRemoteCameraOff", { isCamOff, userId: socket.id });
  }
});

document.addEventListener("DOMContentLoaded", () => {
  const urlParams = new URLSearchParams(window.location.search);
  const roomIdFromURL = urlParams.get("roomId");
  const bookingIdFromURL = urlParams.get("bookingId");

  if (roomIdFromURL) {
    console.log("Checking if room exists:", roomIdFromURL);

    // Ask server if room exists before joining
    socket.emit("checkRoom", roomIdFromURL, (roomExists) => {
      if (roomExists) {
        console.log("Auto-joining existing room:", roomIdFromURL);
        socket.emit("joinRoom", {
          roomId: roomIdFromURL,
          username: userName,
          displayName: displayName,
          bookingId: bookingIdFromURL
        });
      } else {
        if (user_data.is_allowed) {
          console.log("Room does not exist. Creating a new room...");
          socket.emit("createRoom", {
            roomId: roomIdFromURL,
            username: userName,
            displayName: displayName,
            bookingId: bookingIdFromURL
          });
        } else {
          window.location.href = "/upcoming-sessions/";
        }
      }
    });
  }
});


let timerInterval;
function startConnectionTimer() {
  let seconds = 0;
  const timerDisplay = document.querySelector("#connection-timer");

  if (!timerDisplay) return;

  timerDisplay.innerHTML = formatTime(seconds);

  timerInterval = setInterval(() => {
    seconds++;
    timerDisplay.innerHTML = formatTime(seconds);
  }, 1000);
}

function formatTime(seconds) {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}


// ----------------------------- SCREEN SHARING -------------------------------


const shareScreenBtn = document.getElementById('shareScreenBtn');
let screenTrack;

shareScreenBtn.addEventListener('click', async () => {
  try {
    const screenStream = await navigator.mediaDevices.getDisplayMedia({ video: true });
    screenTrack = screenStream.getVideoTracks()[0];

    // Replace the video track in the peer connection
    const sender = peerConnection.getSenders().find(s => s.track.kind === 'video');
    if (sender) {
      sender.replaceTrack(screenTrack);
    }

    // Optional: show local screen preview
    document.getElementById('local-video').srcObject = screenStream;
    document.getElementById('local-video').muted = true;

    // Stop screen sharing when user stops it manually
    screenTrack.onended = async () => {
      const cameraStream = await navigator.mediaDevices.getUserMedia({ video: true });
      const cameraTrack = cameraStream.getVideoTracks()[0];
      sender.replaceTrack(cameraTrack);
      document.getElementById('local-video').srcObject = cameraStream;
      document.getElementById('local-video').muted = true;
    };
  } catch (err) {
    console.error('Error sharing screen:', err);
  }
});
