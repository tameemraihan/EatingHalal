let csrf = null;
export async function request(path, options = {}) {
  const headers = { ...options.headers };
  if (options.method && options.method !== "GET" && csrf)
    headers[csrf.csrfHeader] = csrf.csrfToken;
  const response = await fetch(path, {
    ...options,
    headers,
    credentials: "same-origin",
  });
  if (response.status === 204) return null;
  const data = await response.json().catch(() => ({}));
  if (!response.ok)
    throw new Error(
      data.message ||
        (response.status === 401
          ? "Please sign in to continue."
          : response.status === 403
            ? "You do not have permission for this action."
            : "The request could not be completed. Please try again."),
    );
  return data;
}
export async function getSession() {
  const session = await request("/api/session");
  csrf = session;
  return session;
}
export const sendJson = (body) => ({
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});
export const emptyDraft = () => ({
  productName: "",
  ingredients: "",
  manufacturer: "",
  manufacturerAddress: "",
  countryOfOrigin: "",
});
export function validateImage(file) {
  if (!file) return "Choose an image to continue.";
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type))
    return "Choose a JPEG, PNG or WebP image. HEIC and HEIF are not supported.";
  if (file.size > 5 * 1024 * 1024) return "Choose an image smaller than 5 MB.";
  if (file.size === 0) return "This image is empty. Choose another image.";
  return "";
}
