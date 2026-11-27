import { createServer } from 'vite'
export default async function setup() {
  if (process.env.TEST_BASE_URL) return
  const server = await createServer({
    server: { port: 8791, host: '127.0.0.1', strictPort: true },
  })
  await server.listen()
  return () => server.close()
}
