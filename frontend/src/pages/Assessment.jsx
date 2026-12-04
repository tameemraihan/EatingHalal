import React, { useState } from "react";
import {
  Box,
  Breadcrumbs,
  Button,
  ButtonBase,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  Divider,
  Link,
  Paper,
  Stack,
  Typography,
} from "@mui/material";
import { ProductAvatar } from "../components/Shared.jsx";
export const verdictColor = (verdict) =>
  ({ Halal: "success", Haram: "error", Mashbooh: "warning", Unknown: "info" })[
    verdict
  ] || "info";
const verdictTextColor = (verdict) =>
  ({
    Halal: "#008a00",
    Haram: "#d70015",
    Mashbooh: "#b25000",
    Unknown: "#0071e3",
  })[verdict] || "text.primary";
export default function Assessment({
  assessment,
  entries,
  session,
  busy,
  onBack,
  onAdd,
  onSave,
  onSignIn,
  onDelete,
  admin = false,
  backLabel = "Product check",
  images = [],
}) {
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [selectedImage, setSelectedImage] = useState(null);
  const { product } = assessment;
  const inList = entries.some((entry) => entry.product.id === product.id);
  return (
    <section aria-label="Assessment details">
      <Breadcrumbs mb={2}>
        <Link
          component="button"
          disabled={busy}
          underline="hover"
          onClick={onBack}
          sx={{ minHeight: 44, display: "inline-flex", alignItems: "center" }}
        >
          {admin ? "Stored assessments" : backLabel}
        </Link>
        <Typography color="text.primary" sx={{ overflowWrap: "anywhere" }}>
          {product.name}
        </Typography>
      </Breadcrumbs>
      <Stack
        direction="row"
        useFlexGap
        spacing={2}
        alignItems="center"
        mb={3}
        sx={{ flexWrap: "wrap" }}
      >
        <ProductAvatar product={product} size={{ xs: 72, sm: 96 }} />
        <Box
          flex={1}
          sx={{ minWidth: 0, flexBasis: { xs: "calc(100% - 64px)", sm: 0 } }}
        >
          <Typography
            variant="h4"
            component="h1"
            sx={{ overflowWrap: "anywhere" }}
          >
            {product.name}
          </Typography>
          <Typography color="text.secondary">
            {[product.brand, product.packageDescription]
              .filter(Boolean)
              .join(" · ")}
          </Typography>
        </Box>
        {assessment.persisted && (
          <Chip variant="outlined" label="Stored assessment" />
        )}
      </Stack>
      <Box
        display="grid"
        gridTemplateColumns={{
          xs: "1fr",
          md: "minmax(0,1.7fr) minmax(260px,1fr)",
        }}
        gap={3}
      >
        <Box minWidth={0}>
          <Typography
            component="p"
            variant="h2"
            sx={{ color: verdictTextColor(assessment.verdict), mb: 2 }}
          >
            {assessment.verdict}
          </Typography>
          <Typography variant="h6" mt={3} mb={1}>
            Why this result?
          </Typography>
          <Typography sx={{ overflowWrap: "anywhere" }}>
            {assessment.justification}
          </Typography>
          {assessment.flaggedIngredients?.length > 0 && (
            <Paper variant="outlined" sx={{ mt: 3, p: 2.5 }}>
              <Typography variant="subtitle1" mb={1}>
                Ingredients to review
              </Typography>
              {assessment.flaggedIngredients.map((flag, index) => (
                <Box
                  key={index}
                  sx={{
                    mt: index ? 2 : 0,
                    pt: index ? 2 : 0,
                    borderTop: index ? 1 : 0,
                    borderColor: "divider",
                  }}
                >
                  <Stack
                    direction="row"
                    justifyContent="space-between"
                    useFlexGap
                    gap={1}
                    sx={{ flexWrap: "wrap" }}
                  >
                    <Typography variant="subtitle2">
                      {flag.ingredient}
                    </Typography>
                    <Chip
                      size="small"
                      color={
                        flag.classification === "PROHIBITED"
                          ? "error"
                          : "warning"
                      }
                      variant="outlined"
                      label={
                        flag.classification === "PROHIBITED"
                          ? "Prohibited"
                          : "Needs clarification"
                      }
                    />
                  </Stack>
                  <Typography
                    variant="body2"
                    color="text.secondary"
                    mt={1}
                    sx={{ overflowWrap: "anywhere" }}
                  >
                    Label evidence: “{flag.evidence}”
                  </Typography>
                </Box>
              ))}
            </Paper>
          )}
          <Typography variant="h6" mt={3} mb={1}>
            Ingredients on the label
          </Typography>
          <Typography sx={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>
            {assessment.formattedIngredients ||
              product.ingredients ||
              "Ingredient information is unavailable for this stored result."}
          </Typography>
          {(product.brand ||
            product.manufacturerAddress ||
            product.countryOfOrigin ||
            product.labels) && (
            <Box mt={3}>
              <Typography variant="h6" mb={1}>
                Product information
              </Typography>
              {product.brand && (
                <Typography variant="body2">
                  Manufacturer / brand: {product.brand}
                </Typography>
              )}
              {product.manufacturerAddress && (
                <Typography variant="body2">
                  Manufacturer address: {product.manufacturerAddress}
                </Typography>
              )}
              {product.countryOfOrigin && (
                <Typography variant="body2">
                  Country of origin: {product.countryOfOrigin}
                </Typography>
              )}
              {product.labels && (
                <Typography variant="body2">
                  Labels: {product.labels}
                </Typography>
              )}
            </Box>
          )}
        </Box>
        <Paper
          variant="outlined"
          sx={{ p: { xs: 2, sm: 2.5 }, minWidth: 0, alignSelf: "start" }}
        >
          <Typography variant="h6" mb={2}>
            Assessment details
          </Typography>
          <Box
            display="grid"
            gridTemplateColumns={{
              xs: "minmax(0,1fr)",
              sm: "repeat(2,minmax(0,1fr))",
              md: "minmax(0,1fr)",
            }}
            gap={2}
          >
            <Box>
              <Typography variant="subtitle2" color="text.secondary" mb={0.5}>
                Confidence
              </Typography>
              <Typography>
                {assessment.confidence > 0
                  ? Math.round(assessment.confidence * 100) +
                    "% · Model estimate"
                  : "Not supplied"}
              </Typography>
            </Box>
            <Box>
              <Typography variant="subtitle2" color="text.secondary" mb={0.5}>
                Evidence source
              </Typography>
              <Typography sx={{ overflowWrap: "anywhere" }}>
                {product.source?.replace(/\s*\(not saved\)\s*$/i, "")}
              </Typography>
              {product.sourceUrl && (
                <Link
                  href={product.sourceUrl}
                  target="_blank"
                  rel="noreferrer"
                  variant="body2"
                  sx={{
                    minHeight: 44,
                    display: "inline-flex",
                    alignItems: "center",
                  }}
                >
                  View source
                </Link>
              )}
            </Box>
            <Box>
              <Typography variant="subtitle2" color="text.secondary" mb={0.5}>
                Assessed
              </Typography>
              <Typography>
                {new Date(assessment.assessedAt).toLocaleDateString()}
              </Typography>
            </Box>
            <Box>
              <Typography variant="subtitle2" color="text.secondary" mb={0.5}>
                Limitations
              </Typography>
              <Typography variant="body2">
                {assessment.limitations ||
                  "No additional limitations were supplied with this stored assessment."}
              </Typography>
            </Box>
          </Box>
          {!admin &&
            (!assessment.persisted || assessment.verdict === "Halal") && (
            <Divider sx={{ my: 2 }} />
          )}
          {!admin && !assessment.persisted ? (
            <>
              <Button
                fullWidth
                variant="outlined"
                disabled={busy}
                onClick={onSave}
              >
                Save this product
              </Button>
            </>
          ) : !admin && assessment.verdict === "Halal" ? (
            <Button
              fullWidth
              variant="contained"
              disableElevation
              disabled={busy || inList}
              onClick={session?.username ? () => onAdd(product.id) : onSignIn}
            >
              {inList
                ? "Already in shopping list"
                : session?.username
                  ? "Add to shopping list"
                  : "Sign in to add to your list"}
            </Button>
          ) : null}
          {admin && assessment.persisted && (
            <>
              <Divider sx={{ my: 2 }} />
              <Button
                fullWidth
                color="error"
                variant="outlined"
                disabled={busy}
                onClick={() => setDeleteOpen(true)}
              >
                Delete assessment
              </Button>
            </>
          )}
        </Paper>
      </Box>
      {images.length > 0 && (
        <Box mt={4}>
          <Typography variant="h6" mb={1.5}>
            Product images
          </Typography>
          <Stack direction="row" useFlexGap gap={1.5} flexWrap="wrap">
            {images.map((image) => {
              const label =
                image.role === "FRONT"
                  ? "Front view"
                  : image.role === "PACKAGING"
                    ? "Packaging information"
                    : "Extra view";
              return (
                <ButtonBase
                  key={image.role}
                  onClick={() => setSelectedImage({ ...image, label })}
                  aria-label={`View ${label.toLowerCase()} full size`}
                  sx={{
                    borderRadius: 2,
                    border: 1,
                    borderColor: "divider",
                    overflow: "hidden",
                    bgcolor: "grey.50",
                  }}
                >
                  <Box
                    component="img"
                    src={image.url}
                    alt={label}
                    loading="lazy"
                    sx={{ width: 96, height: 96, objectFit: "cover" }}
                  />
                </ButtonBase>
              );
            })}
          </Stack>
        </Box>
      )}
      <Dialog
        open={Boolean(selectedImage)}
        onClose={() => setSelectedImage(null)}
        maxWidth="md"
        fullWidth
        aria-labelledby="product-image-title"
      >
        <DialogTitle id="product-image-title">
          {selectedImage?.label}
        </DialogTitle>
        <DialogContent sx={{ display: "flex", justifyContent: "center" }}>
          {selectedImage && (
            <Box
              component="img"
              src={selectedImage.url}
              alt={`${selectedImage.label} full size`}
              sx={{ maxWidth: "100%", maxHeight: "75vh", objectFit: "contain" }}
            />
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setSelectedImage(null)}>Close</Button>
        </DialogActions>
      </Dialog>
      <Dialog
        open={deleteOpen}
        onClose={busy ? undefined : () => setDeleteOpen(false)}
        aria-labelledby="delete-assessment-title"
      >
        <DialogTitle id="delete-assessment-title">
          Delete stored assessment?
        </DialogTitle>
        <DialogContent>
          <DialogContentText>
            This deletes the selected assessment for {product.name}. The stored
            product and shopping-list entries will remain.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button disabled={busy} onClick={() => setDeleteOpen(false)}>
            Cancel
          </Button>
          <Button
            color="error"
            variant="contained"
            disableElevation
            disabled={busy}
            onClick={() => {
              setDeleteOpen(false);
              onDelete(assessment.id);
            }}
          >
            Delete assessment
          </Button>
        </DialogActions>
      </Dialog>
    </section>
  );
}
