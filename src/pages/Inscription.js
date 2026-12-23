import React, { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Formik, Form } from 'formik';
import * as Yup from 'yup';
import { toast } from 'react-toastify';
import { useDispatch, useSelector } from 'react-redux';
import { clearError, registerUser, selectAuthError, selectAuthLoading } from '../slices/authSlice';
import AuthLayout, { AuthField } from '../components/AuthLayout';
import { Button } from '../components/ui/Button';

const Inscription = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const loading = useSelector(selectAuthLoading);
  const error = useSelector(selectAuthError);

  useEffect(() => {
    dispatch(clearError());
  }, [dispatch]);

  const validationSchema = Yup.object({
    username: Yup.string()
      .min(3, 'Le nom d\'utilisateur doit contenir au moins 3 caractères.')
      .max(20, 'Le nom d\'utilisateur ne peut pas dépasser 20 caractères.')
      .required('Le nom d\'utilisateur est requis.'),
    email: Yup.string()
      .email('Adresse email invalide.')
      .max(50, 'L\'adresse email ne peut pas dépasser 50 caractères.')
      .required('L\'adresse email est requise.'),
    password: Yup.string()
      .min(8, 'Le mot de passe doit contenir au moins 8 caractères.')
      .max(32, 'Le mot de passe ne peut pas dépasser 32 caractères.')
      .matches(/(?=.*\d)(?=.*[a-z])(?=.*[A-Z])(?=.*[@#$%^&+=!]).{8,}/, 'Le mot de passe doit contenir au moins une lettre majuscule, une lettre minuscule, un chiffre et un caractère spécial.')
      .required('Le mot de passe est requis.'),
    confirmPassword: Yup.string()
      .oneOf([Yup.ref('password'), null], 'Les mots de passe doivent correspondre.')
      .required('La confirmation du mot de passe est requise.')
  });

  const initialValues = {
    username: '',
    email: '',
    password: '',
    confirmPassword: ''
  };

  const onSubmit = async (values, { setSubmitting }) => {
    const { confirmPassword, ...registerData } = values;

    try {
      await dispatch(registerUser(registerData)).unwrap();
      toast.success('Inscription réussie ! Vous pouvez maintenant vous connecter.');
      navigate('/connexion', { state: { email: registerData.email } });
    } catch {
      // Le message d'erreur est affiché sous le formulaire (state.auth.error).
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      light={0.04}
      title="Créer un compte"
      description="Pour enregistrer vos trajets et suivre leur CO₂."
      footer={(
        <>
          Déjà inscrit ?{' '}
          <Link to="/connexion" className="font-semibold text-prune-900 underline underline-offset-4">Se connecter</Link>
        </>
      )}
    >
      <Formik initialValues={initialValues} validationSchema={validationSchema} onSubmit={onSubmit}>
        {({ isSubmitting }) => (
          <Form className="space-y-5">
            <AuthField label="Nom d'utilisateur" name="username" type="text" autoComplete="username" />
            <AuthField label="Email" name="email" type="email" autoComplete="email" placeholder="votre@email.com" />
            <AuthField label="Mot de passe" name="password" type="password" autoComplete="new-password" />
            <AuthField
              label="Confirmer le mot de passe"
              name="confirmPassword"
              type="password"
              autoComplete="new-password"
            />

            {error && <p role="alert" className="font-semibold text-trace-700">{error}</p>}

            <Button type="submit" className="w-full" disabled={isSubmitting || loading}>
              {isSubmitting || loading ? 'Inscription en cours...' : 'Créer un compte'}
            </Button>
          </Form>
        )}
      </Formik>
    </AuthLayout>
  );
};

export default Inscription;
