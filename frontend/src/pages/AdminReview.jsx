import React, { useState } from "react";
import {
  Button,
  Chip,
  FormControl,
  InputLabel,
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
} from "@mui/material";
import { PageTitle } from "../components/Shared.jsx";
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
  const [status, setStatus] = useState("all");
  const filtered = records.filter(
    (item) => status === "all" || item.verdict === status,
  );
  return (
    <>
      <PageTitle
        title="Stored assessments"
        copy="Find and review saved product assessments."
      />
      <Paper variant="outlined" sx={{ p: 2.5, mb: 3 }}>
        <Stack
          component="form"
          onSubmit={onSearch}
          direction={{ xs: "column", sm: "row" }}
          spacing={2}
        >
          <TextField
            fullWidth
            size="small"
            label="Search assessments"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <FormControl size="small" sx={{ minWidth: 170 }}>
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
