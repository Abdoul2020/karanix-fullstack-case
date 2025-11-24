import express from "express";
import dotenv from "dotenv";
import cors from "cors";
import connectDB from "./config/dbconnect.js";
import handleSocketConnection from "./controller/sockets.js";
import http from "http";
import { Server as SocketIO } from "socket.io";
import EventEmitter from "events";
//Middleware imports
import { globalErrorHandler } from "./middleware/error-handler.js";
import { notFound } from "./middleware/not-found.js";
//Routers imports
import authRoute from "./route/authRoute.js";
import operationRoute from "./route/operationRoute.js";
import vehicleRoute from "./route/vehicleRoute.js";
import heartbeatRoute from "./route/heartbeatRoute.js";
import paxRoute from "./route/paxRoute.js";
import { initOperationUtils } from "./utils/operationUtils.js";
import { initVehicleSimulation } from "./utils/vehicleSimulation.js";


dotenv.config();
EventEmitter.defaultMaxListeners = 20; //to avoid warnings
const app = express();
app.use(express.json()); 
app.use(cors());



const server = http.createServer(app);
const io = new SocketIO(server, { cors: { origin: "*" , methods: ["GET", "POST"] } });
// to access the socket
app.use((req,res, next) => {
    req.io = io;
   return next();
});

//intialize the web socket handling logic
handleSocketConnection(io);

//initialize the operation utils
initOperationUtils(io);

//initialize vehicle movement simulation
initVehicleSimulation(io);

//routes
app.use("/api/auth", authRoute);
app.use("/api/operation", operationRoute);
app.use("/api/vehicle", vehicleRoute);
app.use("/api/heartbeat", heartbeatRoute);
app.use("/api", paxRoute);

//error handling middleware
app.use(notFound);
app.use(globalErrorHandler);



const start= async () => {
    try {
        await connectDB();
        server.listen(process.env.PORT, () => {
            console.log(`Server is running on port ${process.env.PORT}`);
        });
    } catch (error) {
        console.log(error);
    }
}

start();