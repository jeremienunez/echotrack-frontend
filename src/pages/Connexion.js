import React, { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Formik, Form } from 'formik';
import * as Yup from 'yup';
import { toast } from 'react-toastify';
import { useDispatch, useSelector } from 'react-redux';
import {
  clearError, loginUser, selectAuthError, selectAuthLoading, selectAuthNotice
} from '../slices/authSlice';
import AuthLayout, { AuthField } from '../components/AuthLayout';
import { Button } from '../components/ui/Button';

const Login = () => {
  const dispatch = useDispatch();
  const location = useLocation();
  const loading = useSelector(selectAuthLoading);
  const error = useSelector(selectAuthError);
  const notice = useSelector(selectAuthNotice);

  // PublicRoute envoie un utilisateur connecté vers son tableau de bord.
  useEffect(() => {
    dispatch(clearError());
  }, [dispatch]);

  const validationSchema = Yup.object({
    email: Yup.string()
      .email('Adresse email invalide.')
      .required('L\'adresse email est requise.'),
    password: Yup.string()
      .min(8, 'Le mot de passe doit contenir au moins 8 caractères.')
      .required('Le mot de passe est requis.'),
  });

  const initialValues = {
    email: location.state?.email ?? '',
    password: '',
  };

  const onSubmit = async (values, { setSubmitting }) => {
    try {
      await dispatch(loginUser(values)).unwrap();
      toast.success('Connexion réussie !');
    } catch {
      // Le message d'erreur est affiché sous le formulaire (state.auth.error).
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      light={0.33}
      title="Connexion"
      description="Retrouvez vos trajets et vos émissions."
      footer={(
        <>
          Vous n'avez pas de compte ?{' '}
          <Link to="/inscription" className="font-semibold text-prune-900 underline underline-offset-4">Inscription</Link>
        </>
      )}
    >
      {notice && (
        <p role="status" className="mb-5 rounded-xl bg-citron-200 px-4 py-3">{notice}</p>
      )}
      <Formik initialValues={initialValues} validationSchema={validationSchema} onSubmit={onSubmit}>
        {({ isSubmitting }) => (
          <Form className="space-y-5">
            <AuthField label="Email" name="email" type="email" autoComplete="email" placeholder="votre@email.com" />
            <div>
              <AuthField label="Mot de passe" name="password" type="password" autoComplete="current-password" />
              <button
                type="button"
                className="mt-1 min-h-11 font-medium text-prune-900 underline underline-offset-4"
                onClick={() => toast.info('La réinitialisation du mot de passe n\'est pas encore disponible.')}
              >
                Mot de passe oublié ?
              </button>
            </div>

            {error && <p role="alert" className="font-semibold text-trace-700">{error}</p>}

            <Button type="submit" className="w-full" disabled={isSubmitting || loading}>
              {isSubmitting || loading ? 'Connexion en cours...' : 'Continuer'}
            </Button>
          </Form>
        )}
      </Formik>
    </AuthLayout>
  );
};

export default Login;
