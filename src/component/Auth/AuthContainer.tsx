import React, { useState } from "react";
import useInput from "./useInput";
import { fireBaseAnalytics, firebaseAuth } from "../../utils/firebase";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
} from "firebase/auth";
import { logEvent } from "firebase/analytics";
import { toast } from "sonner";
import { parseCustomClaims } from "../../utils/auth";
import { createAuthorizedUser } from "../../services/AuthorizedUsersService";
import { AccountPage } from "@/components/AccountPage";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
function AuthContainer() {
  const email = useInput("");
  const password = useInput("");
  const auth = firebaseAuth;
  const [isLoading, setIsLoading] = useState(false);
  const [emailError, setEmailError] = useState("");
  const [passwordError, setPasswordError] = useState("");

  const validateInputs = () => {
    let isValid = true;
    setEmailError("");
    setPasswordError("");

    // Email validation
    if (!email.value) {
      setEmailError("L'email est requis");
      isValid = false;
    } else if (!/\S+@\S+\.\S+/.test(email.value)) {
      setEmailError("Format d'email invalide");
      isValid = false;
    }

    // Password validation
    if (!password.value) {
      setPasswordError("Le mot de passe est requis");
      isValid = false;
    } else if (password.value.length < 6) {
      setPasswordError("Le mot de passe doit contenir au moins 6 caractères");
      isValid = false;
    }

    return isValid;
  };

  const handleAuthError = (error: any) => {
    console.log("error", error);

    // Translate common Firebase auth errors to user-friendly messages
    if (
      error.code === "auth/user-not-found" ||
      error.code === "auth/wrong-password"
    ) {
      toast.error("Email ou mot de passe incorrect");
    } else if (error.code === "auth/email-already-in-use") {
      toast.error("Cet email est déjà utilisé");
    } else if (error.code === "auth/network-request-failed") {
      toast.error("Problème de connexion réseau");
    } else if (error.code === "auth/too-many-requests") {
      toast.error("Trop de tentatives, veuillez réessayer plus tard");
    } else {
      toast.error(error.message);
    }
  };

  const signIn = async (event: React.FormEvent) => {
    event.preventDefault();

    if (isLoading || !validateInputs()) return;

    setIsLoading(true);
    logEvent(fireBaseAnalytics, "auth_button_signIn");

    try {
      if (auth) {
        const userCredential = await signInWithEmailAndPassword(
          auth,
          email.value,
          password.value,
        );
        const user = userCredential.user;

        // Récupérer les custom claims pour déterminer le rôle
        const idTokenResult = await user.getIdTokenResult();
        const { role, isAdmin } = parseCustomClaims(idTokenResult);

        console.log(
          `Utilisateur connecté: ${user.email}, Rôle: ${role}, Admin: ${isAdmin}`,
        );

        const adminBadge = isAdmin ? " (Admin)" : "";
        toast.success(`Bienvenue ${user.email}!${adminBadge}`);
      }
    } catch (error: any) {
      handleAuthError(error);
    } finally {
      setIsLoading(false);
    }
  };

  const signUp = async (event: React.MouseEvent) => {
    event.preventDefault();

    if (isLoading || !validateInputs()) return;

    setIsLoading(true);
    logEvent(fireBaseAnalytics, "auth_button_signUp");

    try {
      if (auth) {
        const userCredential = await createUserWithEmailAndPassword(
          auth,
          email.value,
          password.value,
        );
        const user = userCredential.user;

        // Pour un nouveau compte, pas de custom claims par défaut (role: 'user')
        console.log(
          `Nouveau compte créé: ${user.email}, Rôle: user (par défaut)`,
        );

        // Créer le document utilisateur dans Realtime Database (inactif par défaut)
        try {
          await createAuthorizedUser({
            uid: user.uid,
            email: user.email || "",
            role: "user",
            isActive: false,
            pending: true,
            createdBy: user.uid,
          });
          toast.success(
            `Compte créé avec succès! Votre compte est en attente de validation par un administrateur.`,
          );
        } catch (profileError) {
          console.error(
            "Erreur lors de la création du profil utilisateur:",
            profileError,
          );
          toast.warning(
            "Compte créé, mais erreur lors de la création du profil. Contactez un administrateur.",
          );
        }
      }
    } catch (error: any) {
      handleAuthError(error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AccountPage title="Bienvenue">
      <form className="grid gap-3" noValidate onSubmit={signIn}>
        <Label htmlFor="email">E-mail</Label>
        <Input
          id="email"
          type="email"
          autoComplete="email"
          required
          {...email}
          aria-invalid={!!emailError}
          aria-describedby={emailError ? "email-error" : undefined}
        />
        {emailError && (
          <p className="text-destructive" id="email-error" role="alert">
            {emailError}
          </p>
        )}
        <Label htmlFor="password">Mot de passe</Label>
        <Input
          id="password"
          type="password"
          autoComplete="current-password"
          required
          {...password}
          aria-invalid={!!passwordError}
          aria-describedby={passwordError ? "password-error" : undefined}
        />
        {passwordError && (
          <p className="text-destructive" id="password-error" role="alert">
            {passwordError}
          </p>
        )}
        <Button className="mt-3" disabled={isLoading}>
          {isLoading ? "Connexion…" : "Se connecter"}
        </Button>
        <Button
          variant="outline"
          type="button"
          onClick={signUp}
          disabled={isLoading}
        >
          S'inscrire
        </Button>
      </form>
    </AccountPage>
  );
}
export default AuthContainer;
