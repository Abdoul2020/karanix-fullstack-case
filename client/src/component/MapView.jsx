import React, { useEffect, useRef } from 'react';
import { GoogleMap, Marker, Polyline, useJsApiLoader } from '@react-google-maps/api';

const containerStyle = {
  width: '100%',
  height: '400px'
};

const MapView = ({ route = [], vehiclePos = null, pickupPoints = [] }) => {

  console.log("route exist here", route);
  console.log("vehiclePos exist here", vehiclePos);
  console.log("pickup points exist here", pickupPoints);



  const { isLoaded, loadError } = useJsApiLoader({
    googleMapsApiKey: import.meta.env.VITE_REACT_PUBLIC_GOOGLE_MAPS_API_KEY
  });
  const mapRef = useRef();

  // Helper to check if coordinates are valid
  const isValidCoord = (pos) => {
    return pos && 
           typeof pos.lat === 'number' && 
           typeof pos.lng === 'number' && 
           !isNaN(pos.lat) && 
           !isNaN(pos.lng) &&
           (pos.lat !== 0 || pos.lng !== 0);
  };

  const center = route.length && isValidCoord(route[0])
    ? { lat: route[0].lat, lng: route[0].lng }
    : vehiclePos && isValidCoord(vehiclePos)
      ? { lat: vehiclePos.lat, lng: vehiclePos.lng }
      : pickupPoints.length > 0 && isValidCoord(pickupPoints[0])
        ? { lat: pickupPoints[0].lat, lng: pickupPoints[0].lng }
        : { lat: 0, lng: 0 };

  useEffect(() => {
    if (mapRef.current && vehiclePos && isValidCoord(vehiclePos)) {
      mapRef.current.panTo({ lat: vehiclePos.lat, lng: vehiclePos.lng });
    }
  }, [vehiclePos]);

  if (loadError) return <div>Error loading map</div>;
  if (!isLoaded) return <div>Loading map…</div>;

  return (
    <GoogleMap
      mapContainerStyle={containerStyle}
      center={center}
      zoom={12}
      onLoad={map => (mapRef.current = map)}
    >
      {pickupPoints.map((p, idx) => {
        if (!isValidCoord(p)) return null;
        return (
          <Marker
            key={`pickup-${idx}`}
            position={{ lat: p.lat, lng: p.lng }}
            label={`P${idx + 1}`}
          />
        );
      })}

      {vehiclePos && isValidCoord(vehiclePos) && (
        <Marker
          key="vehicle-marker"
          position={{ lat: vehiclePos.lat, lng: vehiclePos.lng }}
          label={{
            text: "🚐",
            fontSize: "24px",
            fontWeight: "bold"
          }}
          title="Vehicle Location"
          zIndex={1000}
        />
      )}

      {pickupPoints.length > 1 && (
        <Polyline
          path={pickupPoints.map(pt => ({ lat: pt.lat, lng: pt.lng }))}
          options={{ strokeColor: '#3B82F6', strokeWeight: 4 }}
        />
      )}

      {route.length > 1 && (
        <Polyline
          path={route.map(pt => ({ lat: pt.lat, lng: pt.lng }))}
          options={{ strokeColor: '#3B82F6', strokeWeight: 4 }}
        />
      )}
    </GoogleMap>
  );
};

export default MapView;
