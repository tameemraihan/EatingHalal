import React from "react";
import {
  Avatar,
  Box,
  Button,
  Divider,
  InputAdornment,
  List,
  ListItemAvatar,
  ListItemButton,
  ListItemText,
  Paper,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import Search from "@mui/icons-material/Search";
import ImageOutlined from "@mui/icons-material/ImageOutlined";
import ChevronRight from "@mui/icons-material/ChevronRight";
import { PageTitle, ProductAvatar } from "../components/Shared.jsx";
function SearchForm({ query, setQuery, onSearch, busy }) {
  return (
    <Stack
      direction={{ xs: "column", sm: "row" }}
      spacing={1.5}
      component="form"
      onSubmit={onSearch}
    >
      <TextField
        fullWidth
        required
        label="Product name"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="e.g. oat biscuits"
        slotProps={{
          htmlInput: { maxLength: 100 },
          input: {
            startAdornment: (
              <InputAdornment position="start">
                <Search />
              </InputAdornment>
            ),
          },
        }}
      />
      <Button
        type="submit"
        variant="contained"
        disableElevation
        disabled={busy}
        sx={{ px: { xs: 2, sm: 3 }, flexShrink: 0 }}
      >
        Search
      </Button>
    </Stack>
  );
}
export default function ProductCheck({
  query,
  setQuery,
  result,
  onSearch,
  onSelect,
  onImage,
  busy,
  resultsView = false,
}) {
  if (resultsView && result)
    return (
      <>
        <PageTitle
          title="Find your product"
          copy="Check the brand and pack information before opening an assessment."
        />
        <SearchForm {...{ query, setQuery, onSearch, busy }} />
        <Stack
          direction={{ xs: "column", sm: "row" }}
          justifyContent="space-between"
          alignItems={{ sm: "center" }}
          mt={3}
          mb={1}
          spacing={1}
        >
          <Typography variant="subtitle2">
            {result.products.length
              ? result.products.length +
                " matching product" +
                (result.products.length === 1 ? "" : "s")
              : "No products found"}
          </Typography>
          <Button
            disabled={busy}
            startIcon={<ImageOutlined />}
            onClick={onImage}
          >
            Check a label image
          </Button>
        </Stack>
        {result.products.length === 0 ? (
          <Paper
            variant="outlined"
            sx={{ p: { xs: 3, md: 5 }, textAlign: "center" }}
          >
            <Search sx={{ fontSize: 40, color: "text.secondary" }} />
            <Typography variant="h6" mt={2}>
              We couldn’t find that product
            </Typography>
            <Typography color="text.secondary" mt={1} mb={3}>
              Try another name or check the ingredients from a label image.
            </Typography>
            <Button
              disabled={busy}
              variant="contained"
              disableElevation
              onClick={onImage}
            >
              Check a label image
            </Button>
          </Paper>
        ) : (
          <Paper variant="outlined">
            <List disablePadding>
              {result.products.map((product, index) => (
                <React.Fragment key={product.id}>
                  <ListItemButton
                    disabled={busy}
                    onClick={() => onSelect(product.id)}
                    sx={{ p: { xs: 2, sm: 2.5 }, alignItems: "flex-start" }}
                  >
                    <ListItemAvatar sx={{ minWidth: { xs: 60, sm: 76 } }}>
                      <ProductAvatar product={product} />
                    </ListItemAvatar>
                    <ListItemText
                      disableTypography
                      primary={
                        <Typography
                          variant="subtitle1"
                          sx={{ overflowWrap: "anywhere" }}
                        >
                          {product.name}
                        </Typography>
                      }
                      secondary={
                        <>
                          <Typography variant="body2" color="text.secondary">
                            {[product.brand, product.packageDescription]
                              .filter(Boolean)
                              .join(" · ") || "Packaging details unavailable"}
                          </Typography>
                          {product.ingredients && (
                            <Typography
                              variant="body2"
                              color="text.secondary"
                              mt={0.5}
                              sx={{
                                display: "-webkit-box",
                                WebkitLineClamp: 2,
                                WebkitBoxOrient: "vertical",
                                overflow: "hidden",
                              }}
                            >
                              Ingredients: {product.ingredients}
                            </Typography>
                          )}
                        </>
                      }
                    />
                    <ChevronRight color="action" />
                  </ListItemButton>
                  {index < result.products.length - 1 && <Divider />}
                </React.Fragment>
              ))}
            </List>
          </Paper>
        )}
        {result.sourceMessage && (
          <Typography
            variant="caption"
            color="text.secondary"
            display="block"
            mt={2}
          >
            {result.sourceMessage}
          </Typography>
        )}
      </>
    );
  return (
    <Box maxWidth={920} mx="auto">
      <PageTitle
        title="Check a food product"
        copy="Find an ingredient assessment by product name, or use a label image."
      />
      <Paper variant="outlined" sx={{ p: { xs: 2.5, md: 4 } }}>
        <Typography variant="h6" mb={2}>
          Search by name
        </Typography>
        <SearchForm {...{ query, setQuery, onSearch, busy }} />
        <Divider sx={{ my: 3 }} />
        <Stack
          direction={{ xs: "column", sm: "row" }}
          spacing={2}
          alignItems={{ sm: "center" }}
        >
          <Box flex={1}>
            <Typography variant="subtitle1">Have the packaging?</Typography>
            <Typography variant="body2" color="text.secondary">
              Use an existing image or take a photo of the ingredients.
            </Typography>
          </Box>
          <Button
            variant="outlined"
            disabled={busy}
            startIcon={<ImageOutlined />}
            onClick={onImage}
          >
            Check a label image
          </Button>
        </Stack>
      </Paper>
      <Box mt={5}>
        <Typography variant="h6" gutterBottom>
          What happens next?
        </Typography>
        <Stack direction={{ xs: "column", md: "row" }} spacing={3} mt={2}>
          {[
            [
              "Find the right product",
              "Match the product name, brand and packaging.",
            ],
            [
              "Read the ingredient assessment",
              "See the status, explanation and anything that needs checking.",
            ],
            [
              "Keep your shopping list",
              "Add products with a stored Halal assessment to your personal list.",
            ],
          ].map(([title, copy], index) => (
            <Stack key={title} direction="row" spacing={1.5} flex={1}>
              <Avatar
                sx={{
                  width: 28,
                  height: 28,
                  bgcolor: "grey.100",
                  color: "text.secondary",
                  fontSize: "0.8rem",
                }}
              >
                {index + 1}
              </Avatar>
              <Box>
                <Typography variant="subtitle2">{title}</Typography>
                <Typography variant="body2" color="text.secondary" mt={0.5}>
                  {copy}
                </Typography>
              </Box>
            </Stack>
          ))}
        </Stack>
      </Box>
    </Box>
  );
}
