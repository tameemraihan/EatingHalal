import React, { useEffect, useRef, useState } from "react";
import { Avatar, Box, Button, Paper, Stack, Typography } from "@mui/material";
import Inventory2Outlined from "@mui/icons-material/Inventory2Outlined";
import UploadFileOutlined from "@mui/icons-material/UploadFileOutlined";
import CheckCircleOutlined from "@mui/icons-material/CheckCircleOutlined";
export function PageTitle({ title, copy, action }) {
  return (
    <Stack
      direction={{ xs: "column", sm: "row" }}
      justifyContent="space-between"
      alignItems={{ sm: "center" }}
      spacing={2}
      mb={3}
    >
      <Box minWidth={0} flex={1}>
        <Typography variant="h4" component="h1" gutterBottom>
          {title}
        </Typography>
        {copy && <Typography color="text.secondary">{copy}</Typography>}
      </Box>
      {action && (
        <Box
          sx={{
            flexShrink: 0,
            "& .MuiButton-root": { width: { xs: "100%", sm: "auto" } },
          }}
        >
          {action}
        </Box>
      )}
    </Stack>
  );
}
export function ProductAvatar({ product, size }) {
  return (
    <Avatar
      variant="rounded"
      src={product?.imageUrl || undefined}
      alt={product?.imageUrl ? product.name : ""}
      slotProps={{
        img: { loading: "lazy", referrerPolicy: "no-referrer" },
      }}
      sx={{
        bgcolor: "grey.100",
        color: "text.secondary",
        width: size || { xs: 48, sm: 56 },
        height: size || { xs: 48, sm: 56 },
        flexShrink: 0,
      }}
    >
      <Inventory2Outlined />
    </Avatar>
  );
}
export function useImageUrl(file) {
  const [url, setUrl] = useState("");
  useEffect(() => {
    if (!file) {
      setUrl("");
      return;
    }
    const next = URL.createObjectURL(file);
    setUrl(next);
    return () => URL.revokeObjectURL(next);
  }, [file]);
  return url;
}
export function ImageInput({
  title,
  description,
  file,
  onChange,
  required = false,
  busy = false,
}) {
  const input = useRef(null);
  return (
    <Paper
      variant="outlined"
      sx={{
        p: { xs: 2, sm: 2.5 },
        minWidth: 0,
        textAlign: "center",
        bgcolor: "grey.50",
      }}
    >
      {file ? (
        <CheckCircleOutlined color="success" />
      ) : (
        <UploadFileOutlined color="action" />
      )}
      <Typography variant="subtitle2" mt={1}>
        {title}
        {required ? " *" : ""}
      </Typography>
      <Typography
        variant="body2"
        color="text.secondary"
        mt={0.5}
        mb={1.5}
        sx={{ overflowWrap: "anywhere" }}
      >
        {file ? file.name : description}
      </Typography>
      <Button
        variant="outlined"
        size="small"
        disabled={busy}
        aria-label={(file ? "Replace " : "Choose ") + title.toLowerCase()}
        onClick={() => input.current?.click()}
        sx={{ width: { xs: "100%", sm: "auto" } }}
      >
        {file ? "Replace image" : "Choose image"}
      </Button>
      <input
        ref={input}
        aria-label={title}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        disabled={busy}
        tabIndex={-1}
        onChange={(e) => {
          const chosen = e.target.files?.[0];
          if (chosen) onChange(chosen);
          e.target.value = "";
        }}
        style={{
          position: "absolute",
          width: 1,
          height: 1,
          overflow: "hidden",
          clipPath: "inset(50%)",
        }}
      />
    </Paper>
  );
}
