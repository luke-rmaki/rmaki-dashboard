# deploy/pi2

| File                         | Purpose                                                                                                                                                                                                                     |
| ---------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `dashboard.env.example`      | Documents credential-free production environment; uses absolute SQLite path; copied outside Git at `/home/luke/.config/rmaki-dashboard/dashboard.env`. See change: `hermes-dashboard-mvp`.                                  |
| `release.sh`                 | Snapshots built staging tree, atomically switches `current`/`previous` release links, restarts dashboard, and reverses pointer for rollback. See change: `hermes-dashboard-mvp`.                                            |
| `rmaki-dashboard.service`    | Runs current adapter-node release loopback-only at `127.0.0.1:4173`; uses the separately managed system `hermes-gateway.service`; applies filesystem hardening and restart supervision. See change: `hermes-dashboard-mvp`. |
| `rmaki-hermes-serve.service` | Runs Hermes TUI Gateway loopback-only at `127.0.0.1:9119`; isolates the protected dashboard token while allowing only Hermes runtime state writes. See change: `hermes-dashboard-mvp`.                                      |
