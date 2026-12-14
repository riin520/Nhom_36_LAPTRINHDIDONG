BEGIN;

ALTER TABLE public.don_hang
ALTER COLUMN ma_don SET DEFAULT (
    'HD' || to_char(now() AT TIME ZONE 'Asia/Ho_Chi_Minh', 'YYMMDD')
    || replace(format('%4s', nextval('public.seq_ma_don')), ' ', '0')
);

COMMIT;