import React, { useEffect, useState } from 'react';
import apiClient from '../utils/api';
import socket, { onPaxCheckedIn } from '../utils/socket';

const PaxList = ({ operationId }) => {
  const [paxList, setPaxList] = useState([]);

  useEffect(() => {

    console.log( "operationId", operationId);


    if (!operationId) {
      return
    };

    const fetchPax = async () => {
      try {
        const res = await apiClient.get(
          `/operation/${operationId}/pax`
        );

        console.log( "pax list", res.data);
        setPaxList(res.data.PaxList || []);
      } catch (err) {
        console.error('Error fetching pax list:', err);
      }
    };

    fetchPax();

    const handleCheckedIn = (data) => {
      if (data.operationId === operationId) {
        setPaxList(prev =>
          prev.map(p =>
            p._id === data.paxId ? { ...p, status: 'checked_in' } : p
          )
        );
      }
    };

    onPaxCheckedIn(handleCheckedIn);

    return () => {
      socket.off('pax_checked_in', handleCheckedIn);
    };
  }, [operationId]);

  return (
    <div className="bg-white p-6 rounded-lg shadow">
      <h2 className="text-2xl font-semibold mb-4">Passengers</h2>
      <table className="min-w-full divide-y divide-gray-200">
        <thead>
          <tr className="bg-gray-50">
            <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Seat</th>
            <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Name</th>
            <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Pickup Point</th>
            <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
          </tr>
        </thead>
        <tbody className="bg-white divide-y divide-gray-200">
          {(paxList || []).map(pax => (
            <tr key={pax._id} className="hover:bg-gray-50">
              <td className="px-4 py-2 whitespace-nowrap">{pax.seatNo}</td>
              <td className="px-4 py-2 whitespace-nowrap">{pax.name}</td>
              <td className="px-4 py-2 whitespace-nowrap">{pax.pickupPoint.address}</td>
              <td className="px-4 py-2 whitespace-nowrap">
                <span className={`px-2 py-1 inline-block rounded-full text-xs font-semibold ${
                  pax.status === 'checked_in'
                    ? 'bg-green-100 text-green-800'
                    : (pax.status === 'no_show'
                      ? 'bg-red-100 text-red-800'
                      : 'bg-gray-100 text-gray-800')
                }`}>
                  {pax.status.replace('_', ' ').toUpperCase()}
                </span>
              </td>
            </tr>
          ))}
          {(!paxList || paxList.length === 0) && (
            <tr>
              <td colSpan="4" className="px-4 py-2 text-center text-gray-500">
                No passengers found.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
};

export default PaxList;