import React, { useEffect, useRef, useState } from "react";
import {
  Alert,
  AppBar,
  Box,
  Button,
  Container,
  LinearProgress,
  Link,
  Snackbar,
  Tab,
  Tabs,
  Toolbar,
  Typography,
  useMediaQuery,
} from "@mui/material";
import PersonOutlined from "@mui/icons-material/PersonOutlined";
import {
  emptyDraft,
  getSession,
  request,
  sendJson,
  validateImage,
} from "./api.js";
import ProductCheck from "./pages/ProductCheck.jsx";
import Assessment from "./pages/Assessment.jsx";
import ImageCheck from "./pages/ImageCheck.jsx";
import ShoppingList from "./pages/ShoppingList.jsx";
import AdminReview from "./pages/AdminReview.jsx";
import AccountDialog from "./components/AccountDialog.jsx";
import SaveProductDialog from "./components/SaveProductDialog.jsx";
import { PageTitle } from "./components/Shared.jsx";

const readRoute = () =>
  [
    "check",
    "results",
    "image",
    "review",
    "assessment",
    "list",
    "admin",
  ].includes(location.hash.slice(1))
    ? location.hash.slice(1)
    : "check";
export default function App() {
  const compactNavigation = useMediaQuery((theme) =>
    theme.breakpoints.down("lg"),
  );
  const [route, setRoute] = useState(readRoute),
    [session, setSession] = useState(null),
    [entries, setEntries] = useState([]),
    [query, setQuery] = useState(""),
    [result, setResult] = useState(null),
    [assessment, setAssessment] = useState(null),
    [assessmentOrigin, setAssessmentOrigin] = useState("check"),
    [productImages, setProductImages] = useState([]);
  const [file, setFile] = useState(null),
    [extraction, setExtraction] = useState(null),
    [draft, setDraft] = useState(emptyDraft),
    [accountOpen, setAccountOpen] = useState(false),
    [saveOpen, setSaveOpen] = useState(false),
    [adminQuery, setAdminQuery] = useState(""),
    [records, setRecords] = useState([]);
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [notice, setNotice] = useState("");
  const [listState, setListState] = useState("loading"),
    [adminState, setAdminState] = useState("loading");
  const working = useRef(false);
  const loadedRoute = useRef(null);
  const main = useRef(null);
  function focusContent() {
    const target = main.current?.querySelector("h1") || main.current;
    target?.setAttribute("tabindex", "-1");
    target?.focus({ preventScroll: true });
  }
  function navigate(next) {
    location.hash = next;
    setRoute(next);
    setError("");
    window.scrollTo(0, 0);
  }
  useEffect(() => {
    const listener = () => {
      setRoute(readRoute());
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", listener);
    return () => window.removeEventListener("hashchange", listener);
  }, []);
  useEffect(() => {
    focusContent();
  }, [route]);
  async function refreshList() {
    setListState("loading");
    try {
      setEntries(await request("/api/me/shopping-list/entries"));
      setListState("ready");
    } catch (exception) {
      setEntries([]);
      setListState("error");
      throw exception;
    }
  }
  async function imagesFor(productId) {
    if (!productId) return [];
    try {
      return await request("/api/products/" + productId + "/images");
    } catch {
      return [];
    }
  }
  async function refreshAdmin() {
    setAdminState("loading");
    try {
      setRecords(
        await request(
          "/api/admin/assessments?query=" + encodeURIComponent(adminQuery),
        ),
      );
      setAdminState("ready");
    } catch (exception) {
      setRecords([]);
      setAdminState("error");
      throw exception;
    }
  }
  async function refreshSession() {
    const current = await getSession();
    setEntries([]);
    setSession(current);
    if (current.username) await refreshList();
  }
  async function run(action) {
    if (working.current) return false;
    working.current = true;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await action();
      return true;
    } catch (exception) {
      setError(exception.message);
      return false;
    } finally {
      working.current = false;
      setBusy(false);
    }
  }
  useEffect(() => {
    run(refreshSession);
  }, []);
  useEffect(() => {
    const isList = route === "list" && session?.username;
    const isAdmin = route === "admin" && session?.admin;
    if (!isList && !isAdmin) {
      loadedRoute.current = null;
      return;
    }
    const key = session.username + ":" + route;
    // Wait for session initialization or sign-in to release the request lock.
    if (busy || working.current || loadedRoute.current === key) return;
    loadedRoute.current = key;
    run(isList ? refreshList : refreshAdmin);
  }, [route, session?.username, session?.admin, busy]);
  function search(event) {
    event.preventDefault();
    run(async () => {
      setResult(null);
      setResult(
        await request(
          "/api/products?query=" + encodeURIComponent(query.trim()),
        ),
      );
      navigate("results");
    });
  }
  function selectProduct(id) {
    run(async () => {
      setAssessment(await request("/api/products/" + id + "/assessment"));
      setProductImages(await imagesFor(id));
      setAssessmentOrigin(route === "list" ? "list" : "results");
      navigate("assessment");
    });
  }
  function chooseImage(chosen) {
    if (chosen) {
      const message = validateImage(chosen);
      if (message) {
        setError(message);
        return;
      }
    }
    setFile(chosen);
    setExtraction(null);
    setDraft(emptyDraft());
    navigate("image");
  }
  function extract() {
    run(async () => {
      const message = validateImage(file);
      if (message) throw new Error(message);
      const body = new FormData();
      body.append("photo", file);
      const value = await request("/api/photos", { method: "POST", body });
      setExtraction(value);
      setDraft(
        Object.fromEntries(
          Object.keys(emptyDraft()).map((key) => [
            key,
            value[key]?.value || "",
          ]),
        ),
      );
      navigate("review");
    });
  }
  function assess(event) {
    event.preventDefault();
    run(async () => {
      if (!draft.ingredients.trim())
        throw new Error("Enter ingredients before continuing.");
      setAssessment(
        await request("/api/photos/assess", {
          method: "POST",
          ...sendJson(draft),
        }),
      );
      setProductImages([]);
      setAssessmentOrigin("review");
      navigate("assessment");
    });
  }
  function add(id) {
    run(async () => {
      await request("/api/me/shopping-list/entries", {
        method: "POST",
        ...sendJson({ productId: id, quantity: 1 }),
      });
      await refreshList();
      setNotice("Product added to your shopping list.");
    });
  }
  function saveQuantity(id, quantity) {
    run(async () => {
      await request("/api/me/shopping-list/entries/" + id, {
        method: "PATCH",
        ...sendJson({ quantity }),
      });
      await refreshList();
      setNotice("Quantity saved.");
    });
  }
  function remove(id) {
    run(async () => {
      await request("/api/me/shopping-list/entries/" + id, {
        method: "DELETE",
      });
      await refreshList();
      setNotice("Product removed.");
    });
  }
  function clear() {
    run(async () => {
      await request("/api/me/shopping-list/entries", { method: "DELETE" });
      await refreshList();
      setNotice("Shopping list cleared.");
    });
  }
  async function login(username, password) {
    return run(async () => {
      await request("/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ username, password }),
      });
      await refreshSession();
      setAccountOpen(false);
      setNotice("Signed in.");
    });
  }
  function logout() {
    run(async () => {
      await request("/api/logout", { method: "POST" });
      await refreshSession();
      setRecords([]);
      setAssessment(null);
      setProductImages([]);
      setAccountOpen(false);
      setSaveOpen(false);
      navigate("check");
      setNotice("Signed out.");
    });
  }
  function saveProduct({ name, description, front, pack, extra }) {
    run(async () => {
      if (!session?.username)
        throw new Error("Sign in before saving a product.");
      if (!name.trim() || !description.trim())
        throw new Error("Enter a product name and description.");
      for (const image of [front, pack, ...(extra ? [extra] : [])]) {
        const message = validateImage(image);
        if (message) throw new Error(message);
      }
      const body = new FormData();
      for (const [key, value] of Object.entries({
        ...draft,
        productName: name.trim(),
        description: description.trim(),
      }))
        body.append(key, value);
      body.append("frontView", front);
      body.append("packagingView", pack);
      if (extra) body.append("extraView", extra);
      const saved = await request("/api/photos/save", { method: "POST", body });
      setAssessment(saved);
      setProductImages(await imagesFor(saved.product.id));
      setSaveOpen(false);
      setFile(null);
      setExtraction(null);
      setNotice("Product, assessment and selected images saved.");
    });
  }
  function searchAdmin(event) {
    event.preventDefault();
    run(refreshAdmin);
  }
  function reviewAdmin(id) {
    run(async () => {
      const reviewed = await request("/api/admin/assessments/" + id);
      setAssessment(reviewed);
      setProductImages(await imagesFor(reviewed.product.id));
      setAssessmentOrigin("admin");
      navigate("assessment");
    });
  }
  function deleteAdminAssessment(id) {
    run(async () => {
      await request("/api/admin/assessments/" + id, { method: "DELETE" });
      setAssessment(null);
      setProductImages([]);
      await refreshAdmin();
      navigate("admin");
      setNotice("Stored assessment deleted.");
    });
  }
  const tab =
    route === "list" || (route === "assessment" && assessmentOrigin === "list")
      ? 1
      : session?.admin &&
          (route === "admin" ||
            (route === "assessment" && assessmentOrigin === "admin"))
        ? 2
        : 0;
  const tabs = [
    <Tab
      key="check"
      label="Check a product"
      disabled={busy}
      onClick={() => navigate("check")}
    />,
    <Tab
      key="list"
      label="Shopping list"
      disabled={busy}
      onClick={() => navigate("list")}
    />,
    ...(session?.admin
      ? [
          <Tab
            key="admin"
            label="Admin"
            disabled={busy}
            onClick={() => navigate("admin")}
          />,
        ]
      : []),
  ];
  const isCheck =
    route === "check" ||
    (route === "results" && !result) ||
    (route === "assessment" && !assessment) ||
    (route === "review" && !extraction);
  return (
    <Box
      bgcolor="grey.50"
      sx={{
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        "@supports (min-height: 100dvh)": { minHeight: "100dvh" },
      }}
    >
      <Link
        href="#main-content"
        onClick={(event) => {
          event.preventDefault();
          focusContent();
        }}
        sx={{
          position: "absolute",
          top: -60,
          left: 16,
          zIndex: 1500,
          bgcolor: "background.paper",
          p: 1.5,
          "&:focus": { top: 8 },
        }}
      >
        Skip to content
      </Link>
      <AppBar
        position="static"
        color="inherit"
        elevation={0}
        sx={{ borderBottom: 1, borderColor: "divider" }}
      >
        <Container maxWidth="lg">
          <Toolbar disableGutters sx={{ gap: { xs: 1, sm: 3 } }}>
            <Typography
              variant="h6"
              component="button"
              disabled={busy}
              onClick={() => navigate("check")}
              sx={{
                border: 0,
                bgcolor: "transparent",
                cursor: "pointer",
                fontWeight: 700,
                fontSize: "1.1rem",
                minHeight: 44,
                flexShrink: 0,
              }}
            >
              EatingHalal
            </Typography>
            <Box flex={1} />
            {!compactNavigation && (
              <Tabs value={tab} aria-label="Main navigation">
                {tabs}
              </Tabs>
            )}
            <Button
              variant="outlined"
              disabled={busy}
              size="small"
              startIcon={<PersonOutlined />}
              onClick={() => {
                setError("");
                setAccountOpen(true);
              }}
            >
              <Box
                component="span"
                sx={{
                  maxWidth: { xs: "4rem", sm: "8rem" },
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                }}
              >
                {session?.username || "Sign in"}
              </Box>
            </Button>
          </Toolbar>
          {compactNavigation && (
            <Tabs
              value={tab}
              variant="fullWidth"
              aria-label="Mobile navigation"
              sx={{
                "& .MuiTab-root": {
                  minWidth: 0,
                  px: { xs: 1, sm: 2 },
                  flex: 1,
                },
              }}
            >
              {tabs}
            </Tabs>
          )}
        </Container>
      </AppBar>
      {busy && <LinearProgress aria-label="Processing request" />}
      <Container
        maxWidth="lg"
        component="main"
        id="main-content"
        ref={main}
        tabIndex={-1}
        aria-busy={busy}
        sx={{
          pt: { xs: 3, sm: 4, md: 5 },
          pb: { xs: 4, md: 6 },
          flex: 1,
          minWidth: 0,
        }}
      >
        {error && !accountOpen && !saveOpen && (
          <Alert
            severity="error"
            sx={{ mb: 3 }}
            action={
              !session ? (
                <Button
                  color="inherit"
                  disabled={busy}
                  onClick={() => run(refreshSession)}
                >
                  Retry
                </Button>
              ) : undefined
            }
          >
            {error}
          </Alert>
        )}
        {(isCheck || route === "results") && (
          <ProductCheck
            {...{ query, setQuery, result, busy }}
            resultsView={route === "results" && !!result}
            onSearch={search}
            onSelect={selectProduct}
            onImage={() => navigate("image")}
          />
        )}
        {(route === "image" || (route === "review" && extraction)) && (
          <ImageCheck
            {...{ file, extraction, draft, setDraft, busy }}
            review={route === "review"}
            onFile={chooseImage}
            onExtract={extract}
            onAssess={assess}
            onBack={() => navigate("check")}
          />
        )}
        {route === "assessment" && assessment && (
          <Assessment
            {...{ assessment, entries, session, busy }}
            images={productImages}
            admin={assessmentOrigin === "admin"}
            backLabel={
              assessmentOrigin === "list" ? "Shopping list" : undefined
            }
            onBack={() =>
              navigate(
                assessmentOrigin === "review" && !extraction
                  ? "check"
                  : assessmentOrigin,
              )
            }
            onAdd={add}
            onSave={() => {
              setError("");
              setSaveOpen(true);
            }}
            onSignIn={() => setAccountOpen(true)}
            onDelete={deleteAdminAssessment}
          />
        )}
        {route === "list" && (
          <ShoppingList
            {...{ session, entries, busy, listState }}
            onFind={() => navigate("check")}
            onSignIn={() => setAccountOpen(true)}
            onSave={saveQuantity}
            onRemove={remove}
            onClear={clear}
            onSelect={selectProduct}
            onRetry={() => run(refreshList)}
          />
        )}
        {route === "admin" &&
          (session?.admin ? (
            <AdminReview
              {...{ records, busy, adminState }}
              query={adminQuery}
              setQuery={setAdminQuery}
              onSearch={searchAdmin}
              onReview={reviewAdmin}
              onRetry={() => run(refreshAdmin)}
            />
          ) : (
            <>
              <PageTitle title="Stored assessments" />
              <Alert severity="info">
                Sign in with an administrator account to review stored
                assessments.
              </Alert>
            </>
          ))}
      </Container>
      <Box
        component="footer"
        borderTop={1}
        borderColor="divider"
        bgcolor="background.paper"
        py={2}
        sx={{ pb: "max(16px, env(safe-area-inset-bottom))" }}
      >
        <Container maxWidth="lg">
          <Typography variant="caption" color="text.secondary">
            EatingHalal
          </Typography>
          <Typography variant="caption" color="text.secondary" display="block">
            External product records:{" "}
            <Link href="https://world.openfoodfacts.org">Open Food Facts</Link>,
            licensed under{" "}
            <Link href="https://opendatacommons.org/licenses/odbl/1-0/">
              ODbL
            </Link>
            .
          </Typography>
        </Container>
      </Box>
      <Snackbar
        open={!!notice}
        autoHideDuration={5000}
        onClose={() => setNotice("")}
      >
        <Alert
          severity="success"
          variant="filled"
          onClose={() => setNotice("")}
          role="status"
        >
          {notice}
        </Alert>
      </Snackbar>
      <SaveProductDialog
        open={saveOpen}
        onClose={() => {
          setSaveOpen(false);
          setError("");
        }}
        {...{ draft, packaging: file, session, busy, error }}
        onSignIn={() => setAccountOpen(true)}
        onSave={saveProduct}
      />
      <AccountDialog
        open={accountOpen}
        onClose={() => {
          setAccountOpen(false);
          setError("");
        }}
        {...{ session, busy, error }}
        onLogin={login}
        onLogout={logout}
      />
    </Box>
  );
}
