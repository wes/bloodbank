<script lang="ts">
	let {
		title,
		description,
		url = undefined,
		image = 'https://bloodbank.sh/og.png'
	}: {
		title: string;
		description: string;
		url?: string;
		image?: string;
	} = $props();
</script>

<svelte:head>
	<title>{title}</title>
	<meta name="description" content={description} />
	{#if url}<link rel="canonical" href={url} />{/if}
	<meta property="og:type" content="website" />
	<meta property="og:site_name" content="bloodbank" />
	<meta property="og:title" content={title} />
	<meta property="og:description" content={description} />
	{#if url}<meta property="og:url" content={url} />{/if}
	<meta property="og:image" content={image} />
	<meta property="og:image:width" content="1200" />
	<meta property="og:image:height" content="630" />
	<meta name="twitter:card" content="summary_large_image" />
	<meta name="twitter:title" content={title} />
	<meta name="twitter:description" content={description} />
	<meta name="twitter:image" content={image} />
</svelte:head>
