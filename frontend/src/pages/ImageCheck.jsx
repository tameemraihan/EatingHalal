import React from "react";
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Alert,
  Box,
  Button,
  Paper,
  Stack,
  Step,
  StepLabel,
  Stepper,
  TextField,
  Typography,
  useMediaQuery,
} from "@mui/material";
import ArrowBack from "@mui/icons-material/ArrowBack";
import ExpandMore from "@mui/icons-material/ExpandMore";
import { ImageInput, PageTitle, useImageUrl } from "../components/Shared.jsx";
const reviewAccordionStyles = {
  border: 1,
  borderColor: "divider",
  borderRadius: "14px !important",
  overflow: "hidden",
  "&:before": { display: "none" },
  "&.Mui-expanded": { margin: 0 },
};
const reviewAccordionSummaryStyles = {
  minHeight: 64,
  px: { xs: 2, sm: 2.5 },
  bgcolor: "grey.50",
  transition: "background-color 160ms ease",
  "&:hover": { bgcolor: "grey.100" },
  "&.Mui-expanded": { minHeight: 64 },
  "& .MuiAccordionSummary-content": { my: 1.5 },
  "& .MuiAccordionSummary-content.Mui-expanded": { my: 1.5 },
  "& .MuiAccordionSummary-expandIconWrapper": {
    color: "text.secondary",
    "& .MuiSvgIcon-root": { fontSize: "1.6rem" },
  },
};
const reviewAccordionTitleStyles = {
  fontSize: "1.2rem",
  fontWeight: 650,
  lineHeight: 1.25,
  letterSpacing: "-0.02em",
};
export default function ImageCheck({
  file,
  onFile,
  extraction,
  draft,
  setDraft,
  busy,
  onExtract,
  onAssess,
  onBack,
  review,
}) {
  const compactSteps = useMediaQuery((theme) => theme.breakpoints.down("md"));
  const url = useImageUrl(file);
  const change = (field, value) =>
    setDraft((current) => ({ ...current, [field]: value }));
  return (
    <>
      <Button
        disabled={busy}
        startIcon={<ArrowBack />}
        onClick={onBack}
        sx={{ mb: 2 }}
      >
        Back to product check
      </Button>
      <PageTitle
        title={review ? "Review the ingredients" : "Check a label image"}
        copy={
          review
            ? "Make sure the ingredients match your packaging before continuing."
            : "Choose a clear image of the ingredients from your gallery or camera."
        }
      />
      <Stepper
        alternativeLabel={compactSteps}
        activeStep={review ? 1 : 0}
        sx={{
          mb: { xs: 3, md: 4 },
          "& .MuiStep-root": { minWidth: 0 },
          "& .MuiStepLabel-label": { overflowWrap: "anywhere" },
        }}
      >
        {["Choose image", "Review ingredients", "View assessment"].map(
          (step) => (
            <Step key={step}>
              <StepLabel>{step}</StepLabel>
            </Step>
          ),
        )}
      </Stepper>
      {review ? (
        <Box
          display="grid"
          gridTemplateColumns={{
            xs: "minmax(0,1fr)",
            sm: "minmax(180px,0.8fr) minmax(0,1.2fr)",
            md: "320px minmax(0,1fr)",
          }}
          gap={3}
        >
          <Paper
            variant="outlined"
            sx={{
              p: { xs: 2, sm: 2.5 },
              minWidth: 0,
              bgcolor: "grey.50",
              alignSelf: "start",
            }}
          >
            <Typography variant="subtitle2" mb={2}>
              Selected packaging image
            </Typography>
            {url && (
              <Box
                component="img"
                src={url}
                alt="Selected packaging for ingredient review"
                sx={{
                  width: "100%",
                  maxHeight: { xs: 140, sm: 260, md: 300 },
                  objectFit: "contain",
                  bgcolor: "white",
                }}
              />
            )}
            <Typography
              variant="caption"
              display="block"
              color="text.secondary"
              mt={1}
              sx={{ overflowWrap: "anywhere" }}
            >
              {file?.name}
            </Typography>
            <Button
              size="small"
              sx={{ mt: 1 }}
              disabled={busy}
              onClick={() => onFile(null)}
            >
              Change image
            </Button>
          </Paper>
          <Box component="form" onSubmit={onAssess} minWidth={0}>
            {extraction?.missingFields?.includes("ingredients") && (
              <Alert severity="warning" sx={{ mb: 2 }}>
                Ingredients could not be extracted. Enter them from the label to
                continue.
              </Alert>
            )}
            <TextField
              label="Ingredients"
              disabled={busy}
              required
              multiline
              minRows={5}
              fullWidth
              value={draft.ingredients}
              onChange={(e) => change("ingredients", e.target.value)}
              slotProps={{ htmlInput: { maxLength: 10000 } }}
            />
            <Accordion
              disableGutters
              elevation={0}
              sx={{ ...reviewAccordionStyles, mt: 3 }}
            >
              <AccordionSummary
                expandIcon={<ExpandMore />}
                sx={reviewAccordionSummaryStyles}
              >
                <Typography component="span" sx={reviewAccordionTitleStyles}>
                  Product details (optional)
                </Typography>
              </AccordionSummary>
              <AccordionDetails sx={{ p: { xs: 2, sm: 2.5 } }}>
                <Stack spacing={2}>
                  {[
                    ["productName", "Product name", 300],
                    ["manufacturer", "Manufacturer", 300],
                    ["manufacturerAddress", "Manufacturer address", 500],
                    ["countryOfOrigin", "Country of origin", 100],
                  ].map(([key, label, maxLength]) => (
                    <TextField
                      key={key}
                      label={label}
                      disabled={busy}
                      value={draft[key]}
                      onChange={(e) => change(key, e.target.value)}
                      slotProps={{ htmlInput: { maxLength } }}
                    />
                  ))}
                </Stack>
              </AccordionDetails>
            </Accordion>
            <Accordion
              disableGutters
              elevation={0}
              sx={{ ...reviewAccordionStyles, mt: 2 }}
            >
              <AccordionSummary
                expandIcon={<ExpandMore />}
                sx={reviewAccordionSummaryStyles}
              >
                <Typography component="span" sx={reviewAccordionTitleStyles}>
                  View label text
                </Typography>
              </AccordionSummary>
              <AccordionDetails sx={{ p: { xs: 2, sm: 2.5 } }}>
                <Typography
                  variant="body2"
                  sx={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}
                >
                  {extraction?.formattedText || extraction?.rawText}
                </Typography>
                {extraction?.uncertainFragments?.length > 0 && (
                  <Typography variant="body2" color="text.secondary" mt={2}>
                    Uncertain text: {extraction.uncertainFragments.join(" · ")}
                  </Typography>
                )}
              </AccordionDetails>
            </Accordion>
            <Stack
              direction={{ xs: "column", sm: "row" }}
              justifyContent="space-between"
              alignItems={{ sm: "center" }}
              spacing={2}
              mt={3}
            >
              <Button
                type="submit"
                variant="contained"
                disableElevation
                disabled={busy}
                sx={{ width: { xs: "100%", sm: "auto" } }}
              >
                Assess ingredients
              </Button>
            </Stack>
          </Box>
        </Box>
      ) : (
        <Box maxWidth={700} mx="auto">
          <ImageInput
            title="Ingredients image"
            description="JPEG, PNG or WebP · Up to 5 MB"
            file={file}
            onChange={onFile}
            busy={busy}
          />
          <Typography variant="body2" color="text.secondary" mt={2}>
            HEIC and HEIF images are not supported.
          </Typography>
          <Button
            fullWidth
            variant="contained"
            disableElevation
            disabled={busy || !file}
            sx={{ mt: 3 }}
            onClick={onExtract}
          >
            Extract ingredients
          </Button>
        </Box>
      )}
    </>
  );
}
