import type { Vehicle } from '../../../../packages/shared/src';

export const vehicleExamples = {
  brand: 'Toyota',
  model: 'Corolla',
  color: 'White',
  plate: 'CXYZ 123',
};
export const formatVehicle = (vehicle: Vehicle) =>
  [vehicle.brand, vehicle.model, vehicle.color, vehicle.plate]
    .map((value) => value.trim())
    .join(' - ');
