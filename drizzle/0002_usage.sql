CREATE TABLE "usage" (
	"key" text NOT NULL,
	"day" text NOT NULL,
	"count" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "usage_key_day_pk" PRIMARY KEY("key","day")
);
