import React, { useState } from "react";
import '@fontsource/roboto/400.css';
import '@fontsource/roboto/500.css';
import '@fontsource/roboto/700.css';
import { createRoot } from "react-dom/client";
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Alert,
  AppBar,
  Avatar,
  Box,
  Breadcrumbs,
  Button,
  Card,
  CardContent,
  Chip,
  Container,
  CssBaseline,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControl,
  IconButton,
  InputAdornment,
  InputLabel,
  Link,
  List,
  ListItem,
  ListItemAvatar,
  ListItemButton,
  ListItemText,
  MenuItem,
  Paper,
  Select,
  Stack,
  Step,
  StepLabel,
  Stepper,
  Tab,
  Tabs,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  ThemeProvider,
  Toolbar,
  Typography,
  createTheme,
} from "@mui/material";
import ArrowBack from "@mui/icons-material/ArrowBack";
import CheckCircleOutline from "@mui/icons-material/CheckCircleOutlined";
import ChevronRight from "@mui/icons-material/ChevronRight";
import Close from "@mui/icons-material/Close";
import DeleteOutline from "@mui/icons-material/DeleteOutlined";
import ExpandMore from "@mui/icons-material/ExpandMore";
import ImageOutlined from "@mui/icons-material/ImageOutlined";
import InfoOutlined from "@mui/icons-material/InfoOutlined";
import Inventory2Outlined from "@mui/icons-material/Inventory2Outlined";
import PersonOutline from "@mui/icons-material/PersonOutlined";
import Search from "@mui/icons-material/Search";
import UploadFileOutlined from "@mui/icons-material/UploadFileOutlined";

// Design-only example data. This module is never imported by the application.
const products = [
  {
    name: "Oat biscuits",
    brand: "Northfield Foods",
    pack: "Original · 250 g",
    ingredients:
      "Oats, wheat flour, sugar, sunflower oil, natural flavouring, salt.",
  },
  {
    name: "Oat biscuits — chocolate",
    brand: "Northfield Foods",
    pack: "Chocolate · 200 g",
    ingredients: "Oats, wheat flour, sugar, cocoa, sunflower oil, salt.",
  },
  {
    name: "Organic oat biscuits",
    brand: "Harvest Kitchen",
    pack: "Organic · 300 g",
    ingredients: "Oats, wheat flour, sunflower oil, sugar, salt.",
  },
];
const theme = createTheme(); // Default Material UI palette, typography and component variants.
const screens = [
  "check",
  "results",
  "assessment",
  "image",
  "review",
  "save",
  "list",
  "admin",
  "account",
  "empty",
];
const names = {
  check: "Check a product",
  results: "Search results",
  assessment: "Assessment",
  image: "Choose image",
  review: "Review ingredients",
  save: "Save product",
  list: "Shopping list",
  admin: "Admin review",
  account: "Sign in",
  empty: "No results",
};
const initial = new URLSearchParams(location.search).get("screen") || "check";

function ProductAvatar() {
  return (
    <Avatar
      variant="rounded"
      sx={{
        bgcolor: "grey.100",
        color: "text.secondary",
        width: 56,
        height: 56,
      }}
    >
      <Inventory2Outlined />
    </Avatar>
  );
}
function Title({ title, copy, action }) {
  return (
    <Stack
      direction="row"
      justifyContent="space-between"
      alignItems="center"
      gap={2}
      mb={3}
    >
      <Box>
        <Typography variant="h4" component="h1" gutterBottom>
          {title}
        </Typography>
        {copy && <Typography color="text.secondary">{copy}</Typography>}
      </Box>
      {action}
    </Stack>
  );
}
function SearchField({ value = "", onSearch }) {
  return (
    <Stack
      direction="row"
      spacing={1}
      component="form"
      onSubmit={(e) => {
        e.preventDefault();
        onSearch();
      }}
    >
      <TextField
        fullWidth
        label="Product name"
        defaultValue={value}
        placeholder="e.g. oat biscuits"
        slotProps={{
          input: {
            startAdornment: (
              <InputAdornment position="start">
                <Search />
              </InputAdornment>
            ),
          },
        }}
      />
      <Button type="submit" variant="contained" disableElevation sx={{ px: 3 }}>
        Search
      </Button>
    </Stack>
  );
}
function IntroHelp() {
  return (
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
                fontSize: 14,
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
  );
}

function Check({ go }) {
  return (
    <Box maxWidth={920} mx="auto">
      <Title
        title="Check a food product"
        copy="Find an ingredient assessment by product name, or use a label image."
      />
      <Paper variant="outlined" sx={{ p: { xs: 2.5, md: 4 } }}>
        <Typography variant="h6" mb={2}>
          Search by name
        </Typography>
        <SearchField onSearch={() => go("results")} />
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
            startIcon={<ImageOutlined />}
            onClick={() => go("image")}
          >
            Check a label image
          </Button>
        </Stack>
      </Paper>
      <IntroHelp />
    </Box>
  );
}
function Results({ go, empty = false }) {
  return (
    <>
      <Title
        title="Find your product"
        copy="Check the brand and pack information before opening an assessment."
      />
      <SearchField value="oat biscuits" onSearch={() => go("results")} />
      <Stack
        direction="row"
        justifyContent="space-between"
        alignItems="center"
        mt={3}
        mb={1}
      >
        <Typography variant="subtitle2">
          {empty ? "No products found" : "3 matching products"}
        </Typography>
        <Button startIcon={<ImageOutlined />} onClick={() => go("image")}>
          Check a label image
        </Button>
      </Stack>
      {empty ? (
        <Paper variant="outlined" sx={{ p: 5, textAlign: "center" }}>
          <Search sx={{ fontSize: 40, color: "text.secondary" }} />
          <Typography variant="h6" mt={2}>
            We couldn’t find that product
          </Typography>
          <Typography color="text.secondary" mt={1} mb={3}>
            Try another name or check the ingredients from a label image.
          </Typography>
          <Button
            variant="contained"
            disableElevation
            onClick={() => go("image")}
          >
            Check a label image
          </Button>
        </Paper>
      ) : (
        <Paper variant="outlined">
          <List disablePadding>
            {products.map((product, index) => (
              <React.Fragment key={product.name}>
                <ListItemButton
                  onClick={() => go(index ? "halal" : "assessment")}
                  sx={{ p: 2.5 }}
                >
                  <ListItemAvatar sx={{ minWidth: 76 }}>
                    <ProductAvatar />
                  </ListItemAvatar>
                  <ListItemText
                    primary={
                      <Typography variant="subtitle1">
                        {product.name}
                      </Typography>
                    }
                    secondary={
                      <>
                        <Typography
                          component="span"
                          variant="body2"
                          display="block"
                        >
                          {product.brand} · {product.pack}
                        </Typography>
                        <Typography
                          component="span"
                          variant="body2"
                          color="text.secondary"
                          display="block"
                          mt={0.5}
                        >
                          Ingredients: {product.ingredients}
                        </Typography>
                      </>
                    }
                  />
                  <ChevronRight color="action" />
                </ListItemButton>
                {index < 2 && <Divider />}
              </React.Fragment>
            ))}
          </List>
        </Paper>
      )}
      <Typography
        variant="caption"
        color="text.secondary"
        display="block"
        mt={2}
      >
        Product information source: EatingHalal database.
      </Typography>
    </>
  );
}

function Verdict({ halal = false }) {
  return (
    <Alert
      severity={halal ? "success" : "warning"}
      icon={<InfoOutlined />}
      sx={{ alignItems: "flex-start" }}
    >
      <Typography variant="h6">{halal ? "Halal · No flagged ingredients" : "Mashbooh · Needs clarification"}</Typography>
      <Typography variant="body2">
        {halal ? "The supplied ingredient list contains no ingredients identified as prohibited in this illustrative assessment." : "The source of the natural flavouring isn’t specified. The other listed ingredients do not raise a concern in this example."}
      </Typography>
    </Alert>
  );
}
function Assessment({ go, temporary = false, halal = false }) {
  return (
    <>
      <Breadcrumbs mb={2}>
        <Link
          component="button"
          underline="hover"
          onClick={() => go("results")}
        >
          Search results
        </Link>
        <Typography color="text.primary">{halal ? "Organic oat biscuits" : "Oat biscuits"}</Typography>
      </Breadcrumbs>
      <Stack direction="row" useFlexGap spacing={2} alignItems="center" mb={3} sx={{flexWrap:'wrap'}}>
        <ProductAvatar />
        <Box flex={1} sx={{minWidth:180}}>
          <Typography variant="h4" component="h1">
            {halal ? "Organic oat biscuits" : "Oat biscuits"}
          </Typography>
          <Typography color="text.secondary">
            {halal ? "Harvest Kitchen · Organic · 300 g" : "Northfield Foods · Original · 250 g"}
          </Typography>
        </Box>
        <Chip
          variant="outlined"
          label={temporary ? "Temporary result" : "Stored assessment"}
        />
      </Stack>
      <Box
        display="grid"
        gridTemplateColumns={{
          xs: "1fr",
          md: "minmax(0,1.7fr) minmax(260px,1fr)",
        }}
        gap={3}
      >
        <Box>
          <Verdict halal={halal}/>
          <Typography variant="h6" mt={3} mb={1}>
            Why this result?
          </Typography>
          <Typography>
            {halal ? "The listed ingredients are oats, wheat flour, sunflower oil, sugar and salt. This illustrative result is based on the supplied ingredient list." : "Most of the listed ingredients are plant-based. Natural flavouring can have different sources, and the label does not provide enough detail to determine its origin."}
          </Typography>
          {!halal && <Paper variant="outlined" sx={{ mt: 3, p: 2.5 }}>
            <Typography variant="subtitle1" mb={1}>
              Ingredient to clarify
            </Typography>
            <Stack direction="row" justifyContent="space-between" mb={1}>
              <Typography variant="subtitle2">Natural flavouring</Typography>
              <Chip
                size="small"
                color="warning"
                variant="outlined"
                label="Source unclear"
              />
            </Stack>
            <Typography variant="body2" color="text.secondary">
              Label evidence: “natural flavouring”
            </Typography>
            <Typography variant="body2" mt={1}>
              Check the source with the manufacturer if this matters to your
              decision.
            </Typography>
          </Paper>}
          <Typography variant="h6" mt={3} mb={1}>
            Ingredients on the label
          </Typography>
          <Typography>{products[halal ? 2 : 0].ingredients}</Typography>
        </Box>
        <Paper variant="outlined" sx={{ p: 2.5, alignSelf: "start" }}>
          <Typography variant="h6" mb={2}>
            Assessment details
          </Typography>
          <Stack spacing={2}>
            <Box>
              <Typography variant="caption" color="text.secondary">
                Confidence
              </Typography>
              <Typography>82% · Model estimate</Typography>
            </Box>
            <Box>
              <Typography variant="caption" color="text.secondary">
                Evidence source
              </Typography>
              <Typography>
                {temporary
                  ? "Your packaging image"
                  : "Stored product information"}
              </Typography>
            </Box>
            <Box>
              <Typography variant="caption" color="text.secondary">
                Limitations
              </Typography>
              <Typography variant="body2">
                Ingredient sources and manufacturing processes are not fully
                described on the label.
              </Typography>
            </Box>
          </Stack>
          <Divider sx={{ my: 2 }} />
          {temporary ? (
            <>
              <Typography variant="body2" color="text.secondary" mb={2}>
                This result hasn’t been saved. You can choose to contribute the
                product.
              </Typography>
              <Button fullWidth variant="outlined" onClick={() => go("save")}>
                Save this product
              </Button>
            </>
          ) : halal ? (
            <Button fullWidth variant="contained" disableElevation onClick={()=>go('list')}>Add to shopping list</Button>
          ) : (
            <Typography variant="body2" color="text.secondary">
              Shopping lists accept products with a stored Halal assessment.
            </Typography>
          )}
        </Paper>
      </Box>
    </>
  );
}

function FileSlot({ title, copy, required = false }) {
  return (
    <Paper
      variant="outlined"
      sx={{ p: 2.5, textAlign: "center", bgcolor: "grey.50" }}
    >
      <UploadFileOutlined color="action" />
      <Typography variant="subtitle2" mt={1}>
        {title}
        {required ? " *" : ""}
      </Typography>
      <Typography variant="body2" color="text.secondary" mt={0.5} mb={1.5}>
        {copy}
      </Typography>
      <Button variant="outlined" size="small">
        Choose image
      </Button>
    </Paper>
  );
}
function ImageFlow({ go, review = false }) {
  return (
    <>
      <Button
        startIcon={<ArrowBack />}
        onClick={() => go("check")}
        sx={{ mb: 2 }}
      >
        Back to product check
      </Button>
      <Title
        title={review ? "Review the ingredients" : "Check a label image"}
        copy={
          review
            ? "Make sure the ingredients match your packaging before continuing."
            : "Choose a clear image of the ingredients from your gallery or camera."
        }
      />
      <Stepper activeStep={review ? 1 : 0} sx={{ mb: 4 }}>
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
          gridTemplateColumns={{ xs: "1fr", md: "320px minmax(0,1fr)" }}
          gap={3}
        >
          <Box>
            <Paper variant="outlined" sx={{ p: 2.5, bgcolor: "grey.50" }}>
              <Typography variant="subtitle2" mb={2}>
                Selected packaging image
              </Typography>
              <Paper variant="outlined" sx={{ p: 2, minHeight: 210 }}>
                <Typography variant="h6" gutterBottom>
                  Oat biscuits
                </Typography>
                <Typography variant="body2">INGREDIENTS</Typography>
                <Typography variant="body2" mt={1}>
                  {products[0].ingredients}
                </Typography>
                <Typography variant="caption" display="block" mt={3}>
                  Northfield Foods
                </Typography>
              </Paper>
              <Typography
                variant="caption"
                display="block"
                color="text.secondary"
                mt={1}
              >
                ingredients.jpg · 1.2 MB
              </Typography>
              <Button size="small" sx={{ mt: 1 }} onClick={() => go("image")}>
                Change image
              </Button>
            </Paper>
          </Box>
          <Box>
            <TextField
              label="Ingredients"
              required
              multiline
              minRows={5}
              fullWidth
              defaultValue={products[0].ingredients}
              helperText="This is the only field required for an assessment."
            />
            <Accordion
              disableGutters
              elevation={0}
              sx={{ mt: 3, border: 1, borderColor: "divider" }}
            >
              <AccordionSummary expandIcon={<ExpandMore />}>
                Product details (optional)
              </AccordionSummary>
              <AccordionDetails>
                <Stack spacing={2}>
                  <TextField label="Product name" defaultValue="Oat biscuits" />
                  <TextField
                    label="Manufacturer"
                    defaultValue="Northfield Foods"
                  />
                  <TextField label="Manufacturer address" />
                  <TextField label="Country of origin" />
                </Stack>
              </AccordionDetails>
            </Accordion>
            <Accordion
              disableGutters
              elevation={0}
              sx={{ mt: 2, border: 1, borderColor: "divider" }}
            >
              <AccordionSummary expandIcon={<ExpandMore />}>
                View extracted text
              </AccordionSummary>
              <AccordionDetails>
                <Typography variant="body2">
                  {products[0].ingredients}
                </Typography>
              </AccordionDetails>
            </Accordion>
            <Stack
              direction={{ xs: "column", sm: "row" }}
              justifyContent="space-between"
              alignItems={{ sm: "center" }}
              gap={2}
              mt={3}
            >
              <Typography variant="body2" color="text.secondary">
                Your image and result won’t be saved automatically.
              </Typography>
              <Button
                variant="contained"
                disableElevation
                onClick={() => go("temporary")}
              >
                Assess ingredients
              </Button>
            </Stack>
          </Box>
        </Box>
      ) : (
        <Box maxWidth={700} mx="auto">
          <FileSlot
            title="Ingredients image"
            copy="JPEG, PNG or WebP · Up to 5 MB"
          />
          <Alert severity="info" sx={{ mt: 3 }}>
            Only the ingredients are needed. A missing product name or
            manufacturer won’t stop the assessment.
          </Alert>
          <Typography variant="body2" color="text.secondary" mt={2}>
            HEIC and HEIF images are not supported.
          </Typography>
          <Button
            fullWidth
            variant="contained"
            disableElevation
            sx={{ mt: 3 }}
            onClick={() => go("review")}
          >
            Extract ingredients
          </Button>
        </Box>
      )}
    </>
  );
}

function SaveDialog({ go }) {
  return (
    <Dialog open fullWidth maxWidth="md" onClose={() => go("assessment")}>
      <DialogTitle>
        Save this product
        <IconButton
          aria-label="Close"
          onClick={() => go("assessment")}
          sx={{ position: "absolute", right: 16, top: 12 }}
        >
          <Close />
        </IconButton>
      </DialogTitle>
      <DialogContent dividers>
        <Typography color="text.secondary" mb={3}>
          Contribute a product name, description and two packaging views. Your
          assessment is only saved when you submit this form.
        </Typography>
        <Stack spacing={2.5}>
          <TextField
            fullWidth
            required
            label="Product name"
            defaultValue="Oat biscuits"
          />
          <TextField
            fullWidth
            required
            label="Product description"
            multiline
            minRows={2}
            defaultValue="Original oat biscuits, 250 g packet."
          />
          <Box
            display="grid"
            gridTemplateColumns={{ xs: "1fr", sm: "1fr 1fr" }}
            gap={2}
          >
            <FileSlot
              required
              title="Product front view"
              copy="Show the product name and packaging."
            />
            <Paper variant="outlined" sx={{ p: 2.5, textAlign: "center" }}>
              <CheckCircleOutline color="success" />
              <Typography variant="subtitle2" mt={1}>
                Packaging information view *
              </Typography>
              <Typography variant="body2" color="text.secondary" mt={0.5}>
                ingredients.jpg · Reused from your assessment
              </Typography>
              <Button size="small" sx={{ mt: 1.5 }}>
                Replace image
              </Button>
            </Paper>
          </Box>
          <Button startIcon={<ImageOutlined />} sx={{ alignSelf: "start" }}>
            Add an extra view (optional)
          </Button>
        </Stack>
      </DialogContent>
      <DialogActions sx={{ p: 2.5 }}>
        <Button onClick={() => go("assessment")}>Cancel</Button>
        <Button
          variant="contained"
          disableElevation
          onClick={() => go("assessment")}
        >
          Save product
        </Button>
      </DialogActions>
    </Dialog>
  );
}

function Shopping({ go }) {
  return (
    <>
      <Title
        title="Shopping list"
        copy="Your saved products, ready for your next shop."
        action={
          <Button variant="outlined" onClick={() => go("check")}>
            Find a product
          </Button>
        }
      />
      <Stack
        direction="row"
        justifyContent="space-between"
        alignItems="center"
        mb={2}
      >
        <Typography color="text.secondary">2 products</Typography>
        <Button color="inherit" size="small">
          Clear list
        </Button>
      </Stack>
      <Paper variant="outlined">
        <List disablePadding>
          {[
            products[2],
            {
              name: "Plain rice cakes",
              brand: "Harvest Kitchen",
              pack: "100 g",
            },
          ].map((product, index) => (
            <React.Fragment key={product.name}>
              <ListItem sx={{ p: 2.5, flexWrap: "wrap", gap: 2 }}>
                <Stack
                  direction="row"
                  alignItems="center"
                  spacing={2}
                  flex={1}
                  minWidth={220}
                >
                  <ProductAvatar />
                  <Box>
                    <Link
                      component="button"
                      underline="hover"
                      variant="subtitle1"
                      onClick={() => go("assessment")}
                    >
                      {product.name}
                    </Link>
                    <Typography variant="body2" color="text.secondary">
                      {product.brand} · {product.pack}
                    </Typography>
                    <Chip
                      size="small"
                      color="success"
                      variant="outlined"
                      label="Halal"
                      sx={{ mt: 1 }}
                    />
                  </Box>
                </Stack>
                <TextField
                  size="small"
                  type="number"
                  label="Quantity"
                  defaultValue={index ? 1 : 2}
                  sx={{ width: 90 }}
                />
                <Button size="small" variant="outlined">
                  Save quantity
                </Button>
                <IconButton aria-label={"Remove " + product.name}>
                  <DeleteOutline />
                </IconButton>
              </ListItem>
              {!index && <Divider />}
            </React.Fragment>
          ))}
        </List>
      </Paper>
      <Button
        startIcon={<ArrowBack />}
        onClick={() => go("check")}
        sx={{ mt: 3 }}
      >
        Continue checking products
      </Button>
    </>
  );
}
function Admin({ go }) {
  return (
    <>
      <Title
        title="Stored assessments"
        copy="Find and review saved product assessments."
      />
      <Paper variant="outlined" sx={{ p: 2.5, mb: 3 }}>
        <Stack direction={{ xs: "column", sm: "row" }} gap={2}>
          <TextField
            label="Search assessments"
            fullWidth
            size="small"
            placeholder="Product name"
            slotProps={{
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <Search />
                  </InputAdornment>
                ),
              },
            }}
          />
          <FormControl size="small" sx={{ minWidth: 170 }}>
            <InputLabel>Status</InputLabel>
            <Select defaultValue="all" label="Status">
              <MenuItem value="all">All statuses</MenuItem>
              <MenuItem value="Halal">Halal</MenuItem>
              <MenuItem value="Haram">Haram</MenuItem>
              <MenuItem value="Mashbooh">Mashbooh</MenuItem>
              <MenuItem value="Unknown">Unknown</MenuItem>
            </Select>
          </FormControl>
          <Button variant="contained" disableElevation>
            Search
          </Button>
        </Stack>
      </Paper>
      <TableContainer component={Paper} variant="outlined">
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Product</TableCell>
              <TableCell>Status</TableCell>
              <TableCell sx={{display:{xs:'none',sm:'table-cell'}}}>Assessment</TableCell>
              <TableCell />
            </TableRow>
          </TableHead>
          <TableBody>
            {products.map((product, index) => (
              <TableRow key={product.name}>
                <TableCell>
                  <Typography variant="subtitle2">{product.name}</Typography>
                  <Typography variant="caption" color="text.secondary">
                    {product.brand}
                  </Typography>
                </TableCell>
                <TableCell>
                  <Chip
                    size="small"
                    variant="outlined"
                    color={index ? "success" : "warning"}
                    label={index ? "Halal" : "Mashbooh"}
                  />
                </TableCell>
                <TableCell sx={{display:{xs:'none',sm:'table-cell'}}}>
                  <Typography variant="body2">
                    {index
                      ? "No flagged ingredients"
                      : "Natural flavouring source unclear"}
                  </Typography>
                </TableCell>
                <TableCell>
                  <Button size="small" onClick={() => go("assessment")}>
                    Review
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </>
  );
}
function Account({ go }) {
  return (
    <Dialog open maxWidth="xs" fullWidth onClose={() => go("check")}>
      <DialogTitle>Sign in to EatingHalal</DialogTitle>
      <DialogContent>
        <Typography variant="body2" color="text.secondary" mb={3}>
          Access your shopping list or save a product you’ve checked.
        </Typography>
        <Stack spacing={2.5}>
          <TextField label="Username" fullWidth />
          <TextField label="Password" type="password" fullWidth />
        </Stack>
      </DialogContent>
      <DialogActions sx={{ p: 3 }}>
        <Button onClick={() => go("check")}>Cancel</Button>
        <Button variant="contained" disableElevation onClick={() => go("list")}>
          Sign in
        </Button>
      </DialogActions>
    </Dialog>
  );
}

function App() {
  const [screen, setScreen] = useState(initial);
  const go = (next) => {
    setScreen(next);
    history.replaceState(null, "", "?screen=" + next);
    window.scrollTo(0, 0);
  };
  const tab = screen === "list" ? 1 : screen === "admin" ? 2 : 0;
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Box minHeight="100vh" bgcolor="grey.50">
        <AppBar
          position="static"
          color="inherit"
          elevation={0}
          sx={{ borderBottom: 1, borderColor: "divider" }}
        >
          <Container maxWidth="lg">
            <Toolbar disableGutters sx={{ gap: 3 }}>
              <Typography
                variant="h6"
                component="button"
                onClick={() => go("check")}
                sx={{
                  border: 0,
                  bgcolor: "transparent",
                  cursor: "pointer",
                  fontWeight: 600,
                }}
              >
                EatingHalal
              </Typography>
              <Box flex={1} />
              <Tabs value={tab} sx={{ display: { xs: "none", sm: "block" } }}>
                <Tab label="Check a product" onClick={() => go("check")} />
                <Tab label="Shopping list" onClick={() => go("list")} />
                {screen === "admin" && (
                  <Tab label="Admin" onClick={() => go("admin")} />
                )}
              </Tabs>
              <Button
                variant="outlined"
                size="small"
                startIcon={<PersonOutline />}
                onClick={() => go("account")}
              >
                Sign in
              </Button>
            </Toolbar>
            <Tabs
              value={tab}
              variant="fullWidth"
              sx={{ display: { xs: "flex", sm: "none" } }}
            >
              <Tab label="Check a product" onClick={() => go("check")} />
              <Tab label="Shopping list" onClick={() => go("list")} />
              {screen === "admin" && (
                <Tab label="Admin" onClick={() => go("admin")} />
              )}
            </Tabs>
          </Container>
        </AppBar>
        <Container
          maxWidth="lg"
          component="main"
          sx={{ pt: { xs: 3, md: 5 }, pb: 6, minHeight: "calc(100vh - 142px)" }}
        >
          {screen === "check" && <Check go={go} />}
          {screen === "results" && <Results go={go} />}
          {screen === "empty" && <Results go={go} empty />}
          {screen === "assessment" && <Assessment go={go} />}
          {screen === "temporary" && <Assessment go={go} temporary />}
          {screen === "halal" && <Assessment go={go} halal />}
          {screen === "image" && <ImageFlow go={go} />}
          {screen === "review" && <ImageFlow go={go} review />}
          {screen === "save" && (
            <>
              <Assessment go={go} temporary />
              <SaveDialog go={go} />
            </>
          )}
          {screen === "list" && <Shopping go={go} />}
          {screen === "admin" && <Admin go={go} />}
          {screen === "account" && (
            <>
              <Check go={go} />
              <Account go={go} />
            </>
          )}
        </Container>
        <Box
          component="footer"
          borderTop={1}
          borderColor="divider"
          bgcolor="background.paper"
          py={2}
        >
          <Container maxWidth="lg">
            <Stack
              direction={{ xs: "column", sm: "row" }}
              justifyContent="space-between"
              spacing={1}
            >
              <Typography variant="caption" color="text.secondary">
                EatingHalal · Ingredient assessments for packaged food
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Design preview · Illustrative data only
              </Typography>
            </Stack>
          </Container>
        </Box>
      </Box>
    </ThemeProvider>
  );
}
createRoot(document.getElementById("root")).render(<App />);
