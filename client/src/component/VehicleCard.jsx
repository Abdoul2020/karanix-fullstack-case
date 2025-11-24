import React from "react";

const VehicleCard = ({ vehicle, onClick }) => {
  return (
    <div
      className="cursor-pointer p-4 bg-white rounded-lg shadow hover:shadow-lg transition"
      onClick={onClick}
    >
      <h3 className="text-xl font-semibold">{vehicle.licensePlate}</h3>
      <p className="text-gray-600">
        Make: {vehicle.make} {vehicle.model}
      </p>
      <p className="text-gray-600">Year: {vehicle.year}</p>
      <p className="text-gray-600">
        Driver: {vehicle.driverId?.username || "Unassigned"}
      </p>
    </div>
  );
};

export default VehicleCard;
