import type { Vehicle } from '../../../../packages/shared/src';

export const vehicleExamples = {
  brand: 'Toyota Corolla',
  color: 'White',
  plate: 'CXYZ 123',
};
export const formatVehicle = (vehicle: Vehicle) =>
  [vehicle.brand, vehicle.color, vehicle.plate].map((value) => value.trim()).join(' - ');
