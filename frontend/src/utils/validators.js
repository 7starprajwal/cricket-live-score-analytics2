export const isValidEmail = (email) => {
  if (!email) return false;

  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
};

export const isValidPassword = (password) => {
  return typeof password === "string" && password.length >= 6;
};

export const isRequired = (value) => {
  return (
    value !== null &&
    value !== undefined &&
    String(value).trim().length > 0
  );
};

export const validateLogin = ({ email, password }) => {
  const errors = {};

  if (!isRequired(email)) {
    errors.email = "Email is required";
  } else if (!isValidEmail(email)) {
    errors.email = "Enter a valid email address";
  }

  if (!isRequired(password)) {
    errors.password = "Password is required";
  }

  return errors;
};

export const validateRegister = ({
  name,
  email,
  password,
  confirmPassword,
}) => {
  const errors = {};

  if (!isRequired(name)) {
    errors.name = "Name is required";
  }

  if (!isRequired(email)) {
    errors.email = "Email is required";
  } else if (!isValidEmail(email)) {
    errors.email = "Enter a valid email address";
  }

  if (!isRequired(password)) {
    errors.password = "Password is required";
  } else if (!isValidPassword(password)) {
    errors.password = "Password must contain at least 6 characters";
  }

  if (password !== confirmPassword) {
    errors.confirmPassword = "Passwords do not match";
  }

  return errors;
};