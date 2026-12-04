import React, { useEffect, useState } from "react";
import {
  Box,
  Button,
  Chip,
  Divider,
  IconButton,
  Link,
  List,
  ListItem,
  Paper,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import DeleteOutlined from "@mui/icons-material/DeleteOutlined";
import { PageTitle, ProductAvatar } from "../components/Shared.jsx";
import { verdictColor } from "./Assessment.jsx";
function Entry({ entry, busy, onSave, onRemove, onSelect }) {
  const [quantity, setQuantity] = useState(entry.quantity);
  useEffect(() => setQuantity(entry.quantity), [entry.quantity]);
  return (
    <ListItem
      sx={{
        p: { xs: 2, sm: 2.5 },
        display: "grid",
        gridTemplateColumns: {
          xs: "minmax(0,1fr) 44px",
          md: "minmax(0,1fr) auto 44px",
        },
        gap: { xs: 1.5, sm: 2 },
      }}
    >
      <Stack
        direction="row"
        alignItems="center"
        spacing={2}
        flex={1}
        minWidth={0}
        sx={{ gridColumn: 1, gridRow: 1 }}
      >
        <ProductAvatar product={entry.product} />
        <Box minWidth={0} flex={1} sx={{ overflowWrap: "anywhere" }}>
          <Link
            component="button"
            underline="hover"
            variant="subtitle1"
            onClick={() => onSelect(entry.product.id)}
            disabled={busy}
            sx={{ textAlign: "left", minHeight: 44, width: "100%" }}
          >
            {entry.product.name}
          </Link>
          <Typography variant="body2" color="text.secondary">
            {[entry.product.brand, entry.product.packageDescription]
              .filter(Boolean)
              .join(" · ")}
          </Typography>
          <Chip
            size="small"
            color={verdictColor(entry.verdict)}
            variant="outlined"
            label={
              entry.verdict + (entry.needsReview ? " · Review required" : "")
            }
            sx={{
              mt: 1,
              maxWidth: "100%",
              height: "auto",
              minHeight: "1.5rem",
              "& .MuiChip-label": { whiteSpace: "normal", py: 0.5 },
            }}
          />
        </Box>
      </Stack>
      <Stack
        component="form"
        alignItems="center"
        sx={{
          display: "grid",
          gridTemplateColumns: {
            xs: "minmax(0,1fr) minmax(0,1fr)",
            md: "5rem auto",
          },
          gap: 1.5,
          gridColumn: { xs: "1 / -1", md: 2 },
          gridRow: { xs: 2, md: 1 },
          minWidth: 0,
        }}
        onSubmit={(e) => {
          e.preventDefault();
          onSave(entry.id, Number(quantity));
        }}
      >
        <TextField
          size="small"
          type="number"
          label="Quantity"
          value={quantity}
          onChange={(e) => setQuantity(e.target.value)}
          disabled={busy}
          required
          slotProps={{
            htmlInput: {
              min: 1,
              max: 999,
              "aria-label": "Quantity for " + entry.product.name,
            },
          }}
          sx={{ width: "100%", minWidth: 0 }}
        />
        <Button size="small" variant="outlined" type="submit" disabled={busy}>
          Save quantity
        </Button>
      </Stack>
      <IconButton
        disabled={busy}
        aria-label={"Remove " + entry.product.name}
        onClick={() => onRemove(entry.id)}
        sx={{ gridColumn: { xs: 2, md: 3 }, gridRow: 1 }}
      >
        <DeleteOutlined />
      </IconButton>
    </ListItem>
  );
}
export default function ShoppingList({
  session,
  entries,
  busy,
  onFind,
  onSignIn,
  onSave,
  onRemove,
  onClear,
  onSelect,
  listState,
  onRetry,
}) {
  return (
    <>
      <PageTitle
        title="Shopping list"
        copy="Your saved products, ready for your next shop."
        action={
          <Button variant="outlined" disabled={busy} onClick={onFind}>
            Find a product
          </Button>
        }
      />
      {!session?.username ? (
        <Paper
          variant="outlined"
          sx={{ p: { xs: 2.5, sm: 4 }, textAlign: "center" }}
        >
          <Typography variant="h6" gutterBottom>
            Sign in to see your shopping list
          </Typography>
          <Typography color="text.secondary" mb={2}>
            Your list is linked to your account.
          </Typography>
          <Button variant="contained" disabled={busy} onClick={onSignIn}>
            Sign in
          </Button>
        </Paper>
      ) : listState === "loading" ? (
        <Typography role="status" color="text.secondary">
          Loading your shopping list…
        </Typography>
      ) : listState === "error" ? (
        <Paper variant="outlined" sx={{ p: 3 }}>
          <Typography gutterBottom>
            Your shopping list could not be loaded.
          </Typography>
          <Button disabled={busy} onClick={onRetry}>
            Retry shopping list
          </Button>
        </Paper>
      ) : entries.length === 0 ? (
        <Paper
          variant="outlined"
          sx={{ p: { xs: 2.5, sm: 4 }, textAlign: "center" }}
        >
          <Typography variant="h6">Your shopping list is empty.</Typography>
          <Typography color="text.secondary" mt={1} mb={2}>
            Add a product after reviewing a stored Halal assessment.
          </Typography>
          <Button disabled={busy} onClick={onFind}>
            Find a product
          </Button>
        </Paper>
      ) : (
        <>
          <Stack
            direction="row"
            justifyContent="space-between"
            alignItems="center"
            mb={2}
          >
            <Typography color="text.secondary">
              {entries.length} {entries.length === 1 ? "product" : "products"}
            </Typography>
            <Button
              color="inherit"
              size="small"
              disabled={busy}
              onClick={onClear}
            >
              Clear list
            </Button>
          </Stack>
          <Paper variant="outlined">
            <List disablePadding>
              {entries.map((entry, index) => (
                <React.Fragment key={entry.id}>
                  <Entry {...{ entry, busy, onSave, onRemove, onSelect }} />
                  {index < entries.length - 1 && <Divider />}
                </React.Fragment>
              ))}
            </List>
          </Paper>
        </>
      )}
    </>
  );
}
