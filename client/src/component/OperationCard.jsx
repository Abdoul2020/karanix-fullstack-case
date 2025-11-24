import React from "react";

const OperationCard = ({ operation, onClick }) => {
  const { tourName, tourDate, startTime, status, checkInCount, totalPax } = operation;

  const checkedIn = Number(checkInCount) || 0;
  const total = Number(totalPax) || 0;
  const checkedPercent = total > 0 ? Math.round((checkedIn / total) * 100) : 0;

  return (
    <div
      className="cursor-pointer p-4 bg-white rounded-lg shadow hover:shadow-lg transition"
      onClick={onClick}
    >
      <h3 className="text-xl font-semibold">{tourName}</h3>
      <p className="text-gray-600">
        Date: {new Date(tourDate).toLocaleDateString()}
      </p>
      <p className="text-gray-600">
        Start Time: {new Date(startTime).toLocaleTimeString()}
      </p>
      <p className="text-gray-600">
        Status:{" "}
        <span
          className={`font-medium ${
            status === "active" ? "text-green-600" : "text-gray-800"
          }`}
        >
          {status}
        </span>
      </p>
      <p className="mt-2 text-gray-700">
        Checked-in: {checkedIn}/{total} ({checkedPercent}%)
      </p>
    </div>
  );
};

export default OperationCard;
