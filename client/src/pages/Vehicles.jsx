import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { fetchVehicles } from "../utils/api";
import VehicleCard from "../component/VehicleCard";

const Vehicles = () => {
  const [vehicles, setVehicles] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetchVehicles();
        setVehicles(res.data.vehicles);
      } catch (err) {
        console.error("Error fetching vehicles:", err);
      }
    };
    load();
  }, []);

  const handleClick = (vehicleId) => {
    navigate(`/vehicles/${vehicleId}`);
  };

  return (
    <div className="p-6">
      <h1 className="text-3xl font-bold mb-4">Vehicles</h1>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {vehicles.map((v) => (
          <VehicleCard
            key={v._id}
            vehicle={v}
            onClick={() => handleClick(v._id)}
          />
        ))}
        {vehicles.length === 0 && (
          <div className="text-gray-600">No vehicles available.</div>
        )}
      </div>
    </div>
  );
};

export default Vehicles;
