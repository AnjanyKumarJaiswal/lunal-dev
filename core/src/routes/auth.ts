import { Router } from 'express'
import { requireAuth } from '../middleware/auth.js'

export const authRouter = Router()

authRouter.get('/me', requireAuth, (req, res) => {
  const user = req.user!
  res.json({
    data: {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      imageUrl: user.imageUrl,
      role: user.role,
      createdAt: user.createdAt,
    },
  })
})
