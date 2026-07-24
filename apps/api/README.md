# apps/api

API en NestJS del visor de perfil de GitHub. Expone `GET /user/:username` y
`GET /health`.

La documentación del proyecto —arquitectura, contrato de la API, pruebas y
despliegue— está en el [README raíz](../../README.md).

```bash
npm install                 # desde la raíz del repositorio
npm run dev:api             # arranca esta API en :3101
npm test --workspace=api    # pruebas unitarias
npm run test:e2e --workspace=api
```
