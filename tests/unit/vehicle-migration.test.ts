import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { expect, it } from 'vitest';
import { vehicleSchema } from '../../packages/shared/src';

it('merges existing vehicle identities without losing plates and supports rolling deployment', async () => {
  const db = new PGlite();
  try {
    await db.exec(readFileSync('packages/party/migrations/001-neon.sql', 'utf8'));
    await db.exec(`INSERT INTO party_families(slug,name) VALUES('999991','One'),('999992','Two'),('999993','Three');
      INSERT INTO party_vehicles(family_id,brand,model,color,plate) VALUES
      (1,'Toyota','Corolla','White','CXYZ 123'),(2,'Tesla Model 3','Model 3','Red','ABCD 456');`);
    await db.exec(
      readFileSync('packages/party/migrations/002-vehicle-identity-prepare.sql', 'utf8'),
    );
    await db.exec(
      "INSERT INTO party_vehicles(family_id,brand,color,plate) VALUES(3,'Honda Civic','Blue','EFGH 789')",
    );
    const migration = readFileSync('packages/party/migrations/003-vehicle-identity.sql', 'utf8');
    await db.exec(migration);
    await db.exec(migration);
    expect(
      (await db.query('SELECT family_id,brand,color,plate FROM party_vehicles ORDER BY family_id'))
        .rows,
    ).toEqual([
      { family_id: 1, brand: 'Toyota Corolla', color: 'White', plate: 'CXYZ 123' },
      { family_id: 2, brand: 'Tesla Model 3', color: 'Red', plate: 'ABCD 456' },
      { family_id: 3, brand: 'Honda Civic', color: 'Blue', plate: 'EFGH 789' },
    ]);
    expect(
      (
        await db.query(
          "SELECT column_name FROM information_schema.columns WHERE table_name='party_vehicles' AND column_name='model'",
        )
      ).rows,
    ).toHaveLength(0);
    expect((await db.query('SELECT revision FROM party_families ORDER BY id')).rows).toEqual([
      { revision: 1 },
      { revision: 1 },
      { revision: 1 },
    ]);
    expect(
      vehicleSchema.parse({ brand: 'Toyota Corolla', color: 'White', plate: 'CXYZ 123' }),
    ).toEqual({ brand: 'Toyota Corolla', color: 'White', plate: 'CXYZ 123' });
  } finally {
    await db.close();
  }
});
