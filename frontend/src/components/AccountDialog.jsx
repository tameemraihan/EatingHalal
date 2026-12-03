import React, { useState } from "react";
import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
export default function AccountDialog({
  open,
  onClose,
  session,
  busy,
  onLogin,
  onLogout,
  error,
}) {
  const [username, setUsername] = useState(""),
    [password, setPassword] = useState("");
  return (
    <Dialog
      open={open}
      maxWidth="xs"
      fullWidth
      slotProps={{
        paper: {
          sx: {
            m: 2,
            width: "calc(100% - 32px)",
            maxHeight: "calc(100dvh - 32px)",
          },
        },
      }}
      onClose={busy ? undefined : onClose}
    >
      <DialogTitle>
        {session?.username ? "Your account" : "Sign in to EatingHalal"}
      </DialogTitle>
      <form
        style={{ display: "flex", flexDirection: "column", minHeight: 0 }}
        onSubmit={(e) => {
          e.preventDefault();
          onLogin(username, password).then((success) => {
            if (success) setPassword("");
          });
        }}
      >
        <DialogContent
          sx={{
            p: { xs: 2, sm: 3 },
            minHeight: 0,
            overscrollBehavior: "contain",
          }}
        >
          {error && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {error}
            </Alert>
          )}
          {session?.username ? (
            <>
              <Typography variant="h6">{session.username}</Typography>
              <Typography color="text.secondary">
                {session.admin ? "Administrator" : "Member account"}
              </Typography>
            </>
          ) : (
            <>
              <Typography variant="body2" color="text.secondary" mb={3}>
                Access your shopping list or save a product you’ve checked.
              </Typography>
              <Stack spacing={2.5}>
                <TextField
                  label="Username"
                  autoComplete="username"
                  required
                  fullWidth
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                />
                <TextField
                  label="Password"
                  autoComplete="current-password"
                  required
                  type="password"
                  fullWidth
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </Stack>
            </>
          )}
          {session?.demo && (
            <Alert severity="info" sx={{ mt: 3 }}>
              Demo accounts: demo, other or admin. Password: demo-password.
            </Alert>
          )}
        </DialogContent>
        <DialogActions sx={{ p: { xs: 2, sm: 3 }, flexShrink: 0 }}>
          <Button disabled={busy} onClick={onClose}>
            Close
          </Button>
          {session?.username ? (
            <Button disabled={busy} onClick={onLogout}>
              Sign out
            </Button>
          ) : (
            <Button
              type="submit"
              variant="contained"
              disableElevation
              disabled={busy || !session}
            >
              Sign in
            </Button>
          )}
        </DialogActions>
      </form>
    </Dialog>
  );
}
