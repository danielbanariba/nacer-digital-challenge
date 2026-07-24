# apps/web

Frontend en Next.js del visor de perfil de GitHub. Renderiza el perfil
consumiendo la API de `apps/api`, nunca `api.github.com` directamente.

La documentación del proyecto —arquitectura, decisiones de diseño y
despliegue— está en el [README raíz](../../README.md).

```bash
npm install         # desde la raíz del repositorio
npm run dev:web     # arranca este frontend en :3100
```

Necesita `API_BASE_URL` apuntando a la API. Copiá `.env.example` a `.env.local`
para desarrollo local.
