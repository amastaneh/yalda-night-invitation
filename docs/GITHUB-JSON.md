# Archived GitHub JSON adapter

This describes a retired storage adapter, not the current application setup. Use [the Neon guide](NEON.md) for production and local development.

The live API always reads and writes PostgreSQL on Neon. It does not read a committed guest roster, create families from local files, fall back to GitHub JSON or serve an empty preview when a database request fails. Families, members, attendance, gifts and parking are managed through the host dashboard.

The old committed roster has been deleted. Test families and the in-memory legacy behavior model live under tests/fixtures/ and contain only fictional data. Production API modules do not import them.

The old GitHub adapter and encrypted response decoder remain only to support historical archive migration and isolated compatibility tests. Any future one-time import requires explicitly supplied, ignored private archive files as documented in [NEON.md](NEON.md). Do not run the importer against the existing production data or restore the old application storage adapter.

Deleting a file in a normal commit does not erase older commits. Repository-history cleanup is a separate, coordinated operation; third-party clones, forks and cached copies may retain past data.
