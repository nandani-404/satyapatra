import './env.js';
import express from 'express';
import session from 'express-session';
import cors from 'cors';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import { loadConfig } from './config.js';
import authRouter from './routes/auth.js';
import authNewRouter from './routes/auth-new.js';
import userRouter from './routes/user.js';
import filesRouter from './routes/files.js';
import metaRouter from './routes/meta.js';
import verifyRouter from './routes/verify.js';
import blockchainRouter from './routes/blockchain.js';
import adminRouter from './routes/admin.js';
import institutesRouter from './routes/institutes.js';
import studentsRouter from './routes/students.js';
import studentPortalRouter from './routes/student-portal.js';
import institutionPortalRouter from './routes/institution-portal.js';
import notificationsRouter from './routes/notifications.js';
import mockRouter from './routes/mock.js';
// Import notification processor to start background processing
import './services/notification-processor.js';

const config = loadConfig();

const app = express();

app.set('trust proxy', 1);

const allowedOrigins = config.allowedOrigins;
app.use(cors({
  origin: function(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    return callback(new Error('Not allowed by CORS'));
  },
  credentials: true
}));

app.use(morgan('dev'));
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));

app.use(session({
  name: 'sid',
  secret: config.sessionSecret,
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    secure: false,
    sameSite: 'lax',
    maxAge: 1000 * 60 * 60 * 8
  }
}));

const limiter = rateLimit({
  windowMs: 60 * 1000,
  max: 120
});
app.use(limiter);

app.get('/health', (req, res) => {
  res.json({ ok: true, service: 'satyapatra-backend' });
});

// Keep old auth for local JWT login, but enable Supabase-backed endpoints too
app.use('/auth', authRouter);
app.use('/', authNewRouter);
app.use('/user', userRouter);
app.use('/files', filesRouter);
app.use('/meta', metaRouter);
app.use('/verify', verifyRouter);
app.use('/blockchain', blockchainRouter);
app.use('/', adminRouter);
app.use('/', institutesRouter);
app.use('/', studentsRouter);
app.use('/', studentPortalRouter);
app.use('/', institutionPortalRouter);
app.use('/', notificationsRouter);
app.use('/mock', mockRouter);

app.use((err, req, res, next) => {
  const status = err.status || 500;
  const message = err.message || 'Internal Server Error';
  res.status(status).json({ error: message });
});

const port = process.env.PORT || 8080;
app.listen(port, () => {
  // eslint-disable-next-line no-console
  console.log(`Server listening on http://localhost:${port}`);
});

