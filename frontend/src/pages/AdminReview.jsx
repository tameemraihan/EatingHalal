import React, { useState } from "react";
import {
  Box,
  Button,
  Chip,
  Divider,
  FormControl,
  InputLabel,
  List,
  ListItem,
  MenuItem,
  Paper,
  Select,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
  useMediaQuery,
} from "@mui/material";
import { PageTitle, ProductAvatar } from "../components/Shared.jsx";
import { verdictColor } from "./Assessment.jsx";
export default function AdminReview({
  records,
  query,
  setQuery,
  busy,
  onSearch,
  onReview,
  adminState,
  onRetry,
}) {
  const compact = useMediaQuery((theme) => theme.breakpoints.down("lg"));
  const [status, setStatus] = useState("all");
  const filtered = records.filter(
    (item) => status === "all" || item.verdict === status,
  );
  return (
    <>
      <PageTitle
        title="Stored assessments"
        copy="Find, review and delete saved product assessments."
      />
      <Paper variant="outlined" sx={{ p: { xs: 2, sm: 2.5 }, mb: 3 }}>
        <Stack
          component="form"
          onSubmit={onSearch}
          sx={{
            display: "grid",
            gridTemplateColumns: {
              xs: "minmax(0,1fr)",
              sm: "repeat(2,minmax(0,1fr))",
              md: "minmax(0,1fr) 10rem auto",
            },
            gap: 2,
          }}
        >
          <TextField
            fullWidth
            size="small"
            label="Search assessments"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            sx={{ minWidth: 0, gridColumn: { sm: "1 / -1", md: 1 } }}
          />
          <FormControl size="small" sx={{ minWidth: 0 }}>
            <InputLabel>Status</InputLabel>
            <Select
              label="Status"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              {["all", "Halal", "Haram", "Mashbooh", "Unknown"].map((item) => (
                <MenuItem key={item} value={item}>
                  {item === "all" ? "All statuses" : item}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          <Button
            variant="contained"
            disableElevation
            disabled={busy}
            type="submit"
          >
            Search
          </Button>
        </Stack>
      </Paper>
      {adminState === "loading" ? (
        <Typography role="status" color="text.secondary">
          Loading stored assessments…
        </Typography>
      ) : adminState === "error" ? (
        <Button disabled={busy} onClick={onRetry}>
          Retry assessments
        </Button>
      ) : filtered.length === 0 ? (
        <Typography color="text.secondary">
          No matching assessments. Try another product name or status.
        </Typography>
      ) : compact ? (
        <Paper variant="outlined">
          <List aria-label="Stored assessments" disablePadding>
            {filtered.map((item, index) => (
              <React.Fragment key={item.id}>
                <ListItem sx={{ display: "block", p: { xs: 2, sm: 2.5 } }}>
                  <Stack direction="row" spacing={2} alignItems="center">
                    <ProductAvatar product={item.product} size={64} />
                    <Box minWidth={0}>
                      <Typography variant="subtitle2">
                        {item.product.name}
                      </Typography>
                      {item.product.brand && (
                        <Typography variant="body2" color="text.secondary">
                          {item.product.brand}
                        </Typography>
                      )}
                    </Box>
                  </Stack>
                  <Stack
                    direction="row"
                    justifyContent="space-between"
                    alignItems="center"
                    useFlexGap
                    flexWrap="wrap"
                    gap={1.5}
                    mt={1.5}
                  >
                    <Chip
                      size="small"
                      variant="outlined"
                      color={verdictColor(item.verdict)}
                      label={item.verdict}
                    />
                    <Button
                      disabled={busy}
                      onClick={() => onReview(item.id)}
                      aria-label={"Review " + item.product.name}
                    >
                      Review
                    </Button>
                  </Stack>
                </ListItem>
                {index < filtered.length - 1 && <Divider component="li" />}
              </React.Fragment>
            ))}
          </List>
        </Paper>
      ) : (
        <TableContainer component={Paper} variant="outlined">
          <Table
            aria-label="Stored assessments"
            sx={{
              tableLayout: "fixed",
              "& .MuiTableCell-root": { px: { xs: 1, sm: 2 } },
            }}
          >
            <TableHead>
              <TableRow>
                <TableCell sx={{ width: 104 }}>Image</TableCell>
                <TableCell sx={{ width: { xs: "35%", sm: "25%" } }}>
                  Product
                </TableCell>
                <TableCell sx={{ width: { xs: "35%", sm: "15%" } }}>
                  Status
                </TableCell>
                <TableCell sx={{ display: { xs: "none", sm: "table-cell" } }}>
                  Assessment
                </TableCell>
                <TableCell sx={{ width: { xs: "30%", sm: "15%" } }}>
                  <Typography variant="inherit">Review</Typography>
                </TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {filtered.map((item) => (
                <TableRow key={item.id}>
                  <TableCell>
                    <ProductAvatar product={item.product} size={72} />
                  </TableCell>
                  <TableCell sx={{ overflowWrap: "anywhere" }}>
                    <Typography variant="subtitle2">
                      {item.product.name}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {item.product.brand}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Chip
                      size="small"
                      variant="outlined"
                      color={verdictColor(item.verdict)}
                      label={item.verdict}
                    />
                  </TableCell>
                  <TableCell sx={{ display: { xs: "none", sm: "table-cell" } }}>
                    <Typography variant="body2">
                      {item.justification}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Button
                      size="small"
                      disabled={busy}
                      sx={{ minWidth: 0 }}
                      onClick={() => onReview(item.id)}
                      aria-label={"Review " + item.product.name}
                    >
                      Review
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}
    </>
  );
}
