import Operation from "../models/Operations.js";


async function checkPendingOperationsThreshold(io){

    try{

        const now = new Date();
        const cutoff= new Date(now.getTime() - (15 * 60 * 1000));

        const operations = await Operation.find({
            status: "active",
            alertTriggered: { $ne: true },
            createdAt: { $lt: cutoff }
        });

        for(const operation of operations){
            const rate = operation.totalPax > 0 ? (operation.checkInCount / operation.totalPax) : 0;

            if (rate < 0.7){
                if (io) {
                    io.to(`operation:${operation._id}`).emit('checkin_alert', {
                        operationId: operation._id,
                        checkedInCount: operation.checkInCount,
                        totalPax: operation.totalPax,
                        rate
                      });
                }

                operation.alertTriggered = true;
                await operation.save();
                console.log(`Alert triggered for operation ${operation._id}: rate=${rate}`);
            }


        }

    }catch(error){
        console.log("Error in checkPendingOperationsThreshold: ", error);
        throw error;
    }

}


function initOperationUtils(io){
    checkPendingOperationsThreshold(io);

    setInterval(() => {
        checkPendingOperationsThreshold(io);
    }, 60 * 1000);
}

export { initOperationUtils };