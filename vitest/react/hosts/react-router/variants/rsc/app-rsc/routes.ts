import { type RouteConfig, index, route } from '@react-router/dev/routes';

export default [index('routes/client-default.tsx'), route('server-wrapped', 'routes/server-wrapped.tsx'), route('server-direct', 'routes/server-direct.tsx')] satisfies RouteConfig;
