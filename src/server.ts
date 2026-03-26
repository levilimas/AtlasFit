import 'dotenv/config'
import { buildApp } from './app.js'
import { startWorker } from './workers/import.worker.js'

const app = buildApp()

const PORT = Number(process.env.PORT) || 3000
const HOST = process.env.HOST || '0.0.0.0'

app.listen({ port: PORT, host: HOST }, (err, address) => {
  if (err) {
    app.log.error(err)
    process.exit(1)
  }

  startWorker(app.log).catch((workerErr) => {
    const msg = workerErr instanceof Error ? workerErr.message : String(workerErr)

    if (msg.includes('auth') || msg.includes('autentica') || msg.includes('password') || msg.includes('senha') || msg.includes('P1000')) {
      app.log.error(
        'Worker não iniciou: falha de autenticação no PostgreSQL. ' +
        'Verifique se o banco está rodando e se DATABASE_URL está correta.'
      )
    } else {
      app.log.error({ error: msg }, 'Worker não iniciou')
    }

    app.log.warn('A API continua funcionando, mas importações não serão processadas até o worker conectar.')
  })
})
