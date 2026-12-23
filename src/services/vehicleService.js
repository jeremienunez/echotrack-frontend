// src/services/vehicleService.js
import api from './api';

const vehicleService = {
  // POST /api/vehicles refuse les champs inconnus et les champs facultatifs vides.
  async add({ brand, model, year, licensePlate }) {
    const { data } = await api.post('/vehicles', {
      brand,
      model,
      year,
      ...(licensePlate && { licensePlate }),
    });
    return data;
  },

  async remove(id) {
    await api.delete(`/vehicles/${id}`);
  },
};

export default vehicleService;
