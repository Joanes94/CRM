const { Router } = require('express');
const { body, param } = require('express-validator');
const { authenticate, requireRole } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const authCtrl = require('../controllers/authController');
const {
  leadsCtrl, clientsCtrl, dealsCtrl,
  transactionsCtrl, productsCtrl, activitiesCtrl,
  getDashboardStats
} = require('../controllers/resourceControllers');

const router = Router();

// ═══════════════════════════════════════════════════════════
//  AUTH
// ═══════════════════════════════════════════════════════════
const authValidation = {
  register: [
    body('email').isEmail().normalizeEmail().withMessage('Email invalide'),
    body('password').isLength({ min: 8 }).withMessage('Mot de passe trop court (min 8 caractères)'),
    body('full_name').trim().notEmpty().withMessage('Nom requis'),
  ],
  login: [
    body('email').isEmail().normalizeEmail(),
    body('password').notEmpty(),
  ],
  changePassword: [
    body('current_password').notEmpty(),
    body('new_password').isLength({ min: 8 }),
  ],
};

router.post('/auth/register',        authValidation.register, validate, authCtrl.register);
router.post('/auth/login',           authValidation.login,    validate, authCtrl.login);
router.post('/auth/refresh',         authCtrl.refresh);
router.post('/auth/logout',          authCtrl.logout);
router.get ('/auth/me',              authenticate, authCtrl.me);
router.patch('/auth/me',             authenticate, authCtrl.updateMe);
router.patch('/auth/password',       authenticate, authValidation.changePassword, validate, authCtrl.changePassword);

// ═══════════════════════════════════════════════════════════
//  DASHBOARD
// ═══════════════════════════════════════════════════════════
router.get('/dashboard/stats', authenticate, getDashboardStats);

// ═══════════════════════════════════════════════════════════
//  Helper : attache les 5 routes CRUD sur un préfixe
// ═══════════════════════════════════════════════════════════
const crudRoutes = (prefix, ctrl, extraRoutes) => {
  router.get   (`${prefix}`,     authenticate, ctrl.list);
  router.get   (`${prefix}/:id`, authenticate, ctrl.getOne);
  router.post  (`${prefix}`,     authenticate, ctrl.create);
  router.patch (`${prefix}/:id`, authenticate, ctrl.update);
  router.delete(`${prefix}/:id`, authenticate, ctrl.remove);
  if (extraRoutes) extraRoutes(router, prefix);
};

// ═══════════════════════════════════════════════════════════
//  LEADS
// ═══════════════════════════════════════════════════════════
crudRoutes('/leads', leadsCtrl, (r, p) => {
  r.post(`${p}/:id/convert`, authenticate, leadsCtrl.convert);
});

// ═══════════════════════════════════════════════════════════
//  CLIENTS
// ═══════════════════════════════════════════════════════════
crudRoutes('/clients', clientsCtrl);

// ═══════════════════════════════════════════════════════════
//  DEALS (Pipeline)
// ═══════════════════════════════════════════════════════════
crudRoutes('/deals', dealsCtrl, (r, p) => {
  r.patch(`${p}/:id/move`, authenticate, [
    body('stage').notEmpty().withMessage('Stage requis'),
    body('position').optional().isInt({ min: 0 }),
    validate
  ], dealsCtrl.move);
});

// ═══════════════════════════════════════════════════════════
//  TRANSACTIONS
// ═══════════════════════════════════════════════════════════
crudRoutes('/transactions', transactionsCtrl);

// ═══════════════════════════════════════════════════════════
//  PRODUCTS
// ═══════════════════════════════════════════════════════════
crudRoutes('/products', productsCtrl);

// ═══════════════════════════════════════════════════════════
//  ACTIVITIES
// ═══════════════════════════════════════════════════════════
crudRoutes('/activities', activitiesCtrl);

module.exports = router;
