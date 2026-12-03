import React, { useEffect, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  Stack,
  TextField,
} from "@mui/material";
import { ImageInput } from "./Shared.jsx";
import Close from "@mui/icons-material/Close";
export default function SaveProductDialog({
  open,
  onClose,
  draft,
  packaging,
  session,
  busy,
  onSignIn,
  onSave,
  error,
}) {
  const [name, setName] = useState(""),
    [description, setDescription] = useState(""),
    [front, setFront] = useState(null),
    [pack, setPack] = useState(null),
    [extra, setExtra] = useState(null);
  useEffect(() => {
    if (open) {
      setName(draft.productName);
      setDescription("");
      setFront(null);
      setPack(packaging);
      setExtra(null);
    }
  }, [open]);
  return (
    <Dialog
      open={open}
      fullWidth
      maxWidth="md"
      onClose={busy ? undefined : onClose}
    >
      <DialogTitle sx={{ pr: 7 }}>
        Save this product
        <IconButton
          aria-label="Close save form"
          disabled={busy}
          onClick={onClose}
          sx={{ position: "absolute", right: 16, top: 12 }}
        >
          <Close />
        </IconButton>
      </DialogTitle>
      <Box
        component="form"
        sx={{
          display: "flex",
          flexDirection: "column",
          minHeight: 0,
          overflow: "hidden",
        }}
        onSubmit={(e) => {
          e.preventDefault();
          onSave({ name, description, front, pack, extra });
        }}
      >
        <DialogContent dividers>
          {error && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {error}
            </Alert>
          )}
          <Stack spacing={2.5}>
            <TextField
              fullWidth
              required
              label="Product name"
              disabled={busy}
              value={name}
              onChange={(e) => setName(e.target.value)}
              slotProps={{ htmlInput: { maxLength: 300 } }}
            />
            <TextField
              fullWidth
              required
              label="Product description"
              disabled={busy}
              multiline
              minRows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              slotProps={{ htmlInput: { maxLength: 300 } }}
            />
            <Box
              display="grid"
              gridTemplateColumns={{ xs: "1fr", sm: "1fr 1fr" }}
              gap={2}
            >
              <ImageInput
                title="Product front view"
                description="Show the product name and packaging."
                file={front}
                onChange={setFront}
                required
                busy={busy}
              />
              <ImageInput
                title="Packaging information view"
                description="Show the ingredients and packaging information."
                file={pack}
                onChange={setPack}
                required
                busy={busy}
              />
            </Box>
            <ImageInput
              title="Extra product view"
              description="Optional additional packaging view."
              file={extra}
              onChange={setExtra}
              busy={busy}
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ p: 2.5 }}>
          <Button disabled={busy} onClick={onClose}>
            Cancel
          </Button>
          {session?.username ? (
            <Button
              type="submit"
              variant="contained"
              disableElevation
              disabled={busy || !front || !pack}
            >
              Save product
            </Button>
          ) : (
            <Button
              variant="contained"
              disableElevation
              disabled={busy}
              onClick={onSignIn}
            >
              Sign in to save
            </Button>
          )}
        </DialogActions>
      </Box>
    </Dialog>
  );
}
