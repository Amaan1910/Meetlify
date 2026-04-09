const fs = require('fs');
const http = require('http')
const express = require('express');
const { v4: uuidv4 } = require('uuid');
const app = express();
const socketio = require("socket.io");
const cors = require("cors");
app.use(cors());

const expressServer = http.createServer(app);
//create our socket.io server... it will listen to our express port
const io = socketio(expressServer,{
    cors: {
        origin: [
            "*",
        ],
        methods: ["GET", "POST"]
    },
    path: "/socket.io/",
});
expressServer.listen(3000);

const users = {};
const rooms = {};

//offers will contain {}
const offers = [
    // offererUserName
    // offer
    // offerIceCandidates
    // answererUserName
    // answer
    // answererIceCandidates
];
const connectedSockets = [
    //username, socketId
]

io.on('connection',(socket)=>{
    // console.log("Someone has connected");
    const userName = socket.handshake.auth.userName;
    const password = socket.handshake.auth.password;

    if(password !== "x"){
        socket.disconnect(true);
        return;
    }
    connectedSockets.push({
        socketId: socket.id,
        userName
    })

    /** 📌 CREATE A NEW ROOM **/
    socket.on("createRoom", ({ roomId, username, displayName, bookingId }) => {
        console.log(`Attempt to create room: ${roomId} by ${username}`);
        rooms[roomId] = { users: [{ socketId: socket.id, username, displayName, bookingId }] };
        socket.join(roomId);
        socket.emit("roomCreated", { roomId, bookingId });
        io.to(roomId).emit("updateUserList", rooms[roomId].users);
        console.log(`${username} created and joined room ${roomId}`);
    });

    // 📌 Join an Existing Room
    socket.on("joinRoom", ({ roomId, username, displayName }) => {
        console.log(`Attempt to join room: ${roomId} by ${username}`);
        if (rooms[roomId]) {
            rooms[roomId].users.push({ socketId: socket.id, username, displayName });
            socket.join(roomId);
            io.to(roomId).emit("updateUserList", rooms[roomId].users);
            console.log(`${username} joined room ${roomId}`);
        } else {
            socket.emit("error", "Room not found!");
        }
    });

    socket.on("checkRoom", (roomId, callback) => {
        callback(!!rooms[roomId]); // Return true if room exists, false otherwise
    });

    // When a user joins, store their username
    socket.on("userJoined", (username) => {
        users[socket.id] = username;
        //io.emit("updateUserList", Object.values(users)); // Send updated user list to all clients
    });

    socket.on('localUserMessage', ({ message, roomId }) => {
        if (!rooms[roomId]) return;
        console.log(`Message from ${socket.id} in room ${roomId}: ${message}`);

        if (rooms[roomId]) {
            // Broadcast the message to everyone in the same room except the sender
            socket.to(roomId).emit('receiveMessage', { senderId: socket.id, message });
        } else {
            console.log(`Room ${roomId} not found, message not sent.`);
            socket.emit("error", "Room not found!");
        }
    });

    socket.on("localUserMessageWithFile", ({ fileName, fileType, fileSize, fileData, message, roomId }) => {
        if (!rooms[roomId]) return;
        const allowedTypes = ["image/png", "image/jpeg", "image/jpg", "application/pdf"];

        if (!allowedTypes.includes(fileType)) {
                console.warn("🚨 File rejected on the server:", fileType);
                socket.emit("fileRejected", { message: "Only images and PDFs are allowed." });
                return;
        }
        console.log("✅ File received:", fileName, "Type:", fileType);

        io.to(roomId).emit("receiveMessageWithFile", { fileName, fileType, fileSize, fileData, message, senderId: socket.id });


        console.log(`File sent: ${fileName}, Type: ${fileType}, Room: ${roomId}`);
    });

    socket.on("localUserFile", ({ fileName, fileType, fileSize, fileData, roomId }) => {
        if (!rooms[roomId]) return;
        const allowedTypes = ["image/png", "image/jpeg", "image/jpg", "application/pdf"];

        if (!allowedTypes.includes(fileType)) {
                console.warn("🚨 File rejected on the server:", fileType);
                socket.emit("fileRejected", { message: "Only images and PDFs are allowed." });
                return;
        }
        console.log("✅ File received:", fileName, "Type:", fileType);

        io.to(roomId).emit("receiveFile", { fileName, fileType, fileSize, fileData, senderId: socket.id });
    });

    socket.on("disconnect", () => {
        let roomId = null;
        for (const id in rooms) {
            if (!rooms[id] || !rooms[id].users) continue;
            const userIndex = rooms[id].users.findIndex(user => user.socketId === socket.id);
            if (userIndex !== -1) {
                rooms[id].users.splice(userIndex, 1);
                roomId = id;
                if (rooms[id].users.length === 0) {
                    delete rooms[id]; // Delete room if empty
                } else {
                    io.to(roomId).emit("updateUserList", rooms[id].users);
                }
                break;
            }
        }
        console.log(`User ${socket.id} disconnected from room ${roomId}`);
    });

    //a new client has joined. If there are any offers available,
    //emit them out
    if(offers.length){
        socket.emit('availableOffers',offers);
    }

    socket.on('newOffer', ({ newOffer, targetUserName, displayName }) => {
        if (targetUserName === userName) {
                console.warn("User attempted to connect to themselves. Ignoring.");
                return;
        }

        console.log(`newOffer triggered ${targetUserName}`);
        const targetUserSocket = connectedSockets.find(s => s.userName === targetUserName);
        console.log('targetUserSocket:', targetUserSocket);
        if (!targetUserSocket) {
                console.log(`User ${targetUserName} not found.`);
                return;
        }

        offers.length = 0;
        offers.push({
            offererUserName: userName,
            offererDisplayName: displayName,
            offer: newOffer,
            offerIceCandidates: [],
            answererUserName: targetUserName,
            answer: null,
            answererIceCandidates: []
        })
        // console.log(newOffer.sdp.slice(50))
        //send out to all connected sockets EXCEPT the caller
        //socket.broadcast.emit('newOfferAwaiting',offers.slice(-1))
        socket.to(targetUserSocket.socketId).emit('newOfferAwaiting', offers);
    })

    socket.on("hangUp", (roomId) => {
        console.log(`User ${socket.id} hung up in room ${roomId}`);
        io.to(roomId).emit("hangUp");

        // Remove the user from the room
        if (rooms[roomId]) {
            rooms[roomId] = rooms[roomId].users.filter(user => user.socketId !== socket.id);
            if (rooms[roomId].length === 0) delete rooms[roomId]; // Delete empty room
        }
        // Broadcast the hangUp event to all connected sockets (except the sender)
        //socket.broadcast.emit("hangUp");
    });

    socket.on('isRemoteCameraOff', ({ isCamOff, userId }) => {
        console.log(`User ${userId} toggled camera: ${isCamOff}`);

        // Broadcast to everyone except the sender
        socket.broadcast.emit('remoteCameraStatus', { isCamOff, userId });
    });


    socket.on('newAnswer', (offerObj, displayName, ackFunction) => {
        console.log("Received newAnswer event with offerObj:", offerObj);

        if (!offerObj) {
                console.error("Error: offerObj is undefined");
                ackFunction({ error: "Invalid offer object" });
                return;
        }

        if (!offerObj.offererUserName) {
                console.error("Error: Missing offererUserName in offerObj", offerObj);
                ackFunction({ error: "Missing offererUserName" });
                return;
        }

        const socketToAnswer = connectedSockets.find(s => s.userName === offerObj.offererUserName);
        if (!socketToAnswer) {
                console.log("No matching socket found");
                ackFunction({ error: "No matching socket" });
                return;
        }

        const socketIdToAnswer = socketToAnswer.socketId;
        const offerToUpdate = offers.find(o => o.offererUserName === offerObj.offererUserName);
        if (!offerToUpdate) {
                console.log("No OfferToUpdate");
                ackFunction({ error: "Offer not found" });
                return;
        }

        ackFunction(offerToUpdate.offerIceCandidates);
        offerToUpdate.answer = offerObj.answer;
        offerToUpdate.answererUserName = userName;
        offerToUpdate.answererDisplayName = displayName;

        socket.to(socketIdToAnswer).emit('answerResponse', offerToUpdate);
    });


    socket.on('sendIceCandidateToSignalingServer',iceCandidateObj=>{
        const { didIOffer, iceUserName, iceCandidate } = iceCandidateObj;
        console.log(`ICE from: ${iceUserName} | didIOffer: ${didIOffer}`);
        console.log("Current socket ID:", socket.id);
        // console.log(iceCandidate);
        if(didIOffer){
            //this ice is coming from the offerer. Send to the answerer
            const offerInOffers = offers.find(o=>o.offererUserName === iceUserName);
            if(offerInOffers){
                offerInOffers.offerIceCandidates.push(iceCandidate)
                // 1. When the answerer answers, all existing ice candidates are sent
                // 2. Any candidates that come in after the offer has been answered, will be passed through
                if(offerInOffers.answererUserName){
                    //pass it through to the other socket
                    const socketToSendTo = connectedSockets.find(s=>s.userName === offerInOffers.answererUserName);
                    if(socketToSendTo){
                        console.log("👉 Sending ICE to answerer:", socketToSendTo.userName, "| Socket:", socketToSendTo.socketId);
                        if (socketToSendTo.socketId === socket.id) {
                                console.warn("🚨 Loopback risk: ICE being sent back to the sender!");
                                return;
                        }
                        socket.to(socketToSendTo.socketId).emit('receivedIceCandidateFromServer',iceCandidate)
                    }else{
                        console.log("Ice candidate recieved but could not find answere")
                    }
                }
            }
        }else{
            //this ice is coming from the answerer. Send to the offerer
            //pass it through to the other socket
            const offerInOffers = offers.find(o=>o.answererUserName === iceUserName);
            const socketToSendTo = connectedSockets.find(s=>s.userName === offerInOffers.offererUserName);
            if(socketToSendTo){
                 console.log("👉 Sending ICE to answerer:", socketToSendTo.userName, "| Socket:", socketToSendTo.socketId);
                 if (socketToSendTo.socketId === socket.id) {
                        console.warn("🚨 Loopback risk: ICE being sent back to the sender!");
                        return;
                 }

                socket.to(socketToSendTo.socketId).emit('receivedIceCandidateFromServer',iceCandidate)
            }else{
                console.log("Ice candidate recieved but could not find offerer")
            }
        }
        // console.log(offers)
    })

})
