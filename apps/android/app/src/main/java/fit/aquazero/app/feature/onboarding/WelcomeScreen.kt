package fit.aquazero.app.feature.onboarding

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.pager.HorizontalPager
import androidx.compose.foundation.pager.rememberPagerState
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.tooling.preview.Preview
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import fit.aquazero.app.R
import fit.aquazero.app.core.designsystem.AssetImage
import fit.aquazero.app.core.designsystem.AzfShapes
import fit.aquazero.app.core.designsystem.AzfSpacing
import fit.aquazero.app.core.designsystem.AzfTheme
import fit.aquazero.app.core.designsystem.BrandAssets
import fit.aquazero.app.core.designsystem.LocalAzfExtended
import fit.aquazero.app.core.designsystem.PrimaryButton
import fit.aquazero.app.core.designsystem.SecondaryButton
import fit.aquazero.app.core.designsystem.revealOnEnter

/** Tight height where the 160.dp mark and display title no longer fit together. */
internal val WelcomeCompactPagerHeight = 400.dp

/** Even tighter: shrink the mark further so the title and subtitle stay visible. */
internal val WelcomeVeryCompactPagerHeight = 300.dp

/** Full-screen height at or below a short phone (360 x 640 dp) after system bars. */
internal val WelcomeCompactScreenHeight = 680.dp

/** Hero mark size for a pager page of [pagerHeight]. Shrinks on short pages. */
internal fun welcomeMarkSize(pagerHeight: Dp): Dp = when {
    pagerHeight < WelcomeVeryCompactPagerHeight -> 72.dp
    pagerHeight < WelcomeCompactPagerHeight -> 96.dp
    else -> 160.dp
}

/** Top padding above the wordmark. Tighter on short screens so the pager keeps room. */
internal fun welcomeHeaderTopPadding(screenHeight: Dp): Dp =
    if (screenHeight < WelcomeCompactScreenHeight) 16.dp else 40.dp

/**
 * Onboarding carousel: 3 slides of brand copy, then Get Started (register)
 * or sign-in. Mirrors the web's `Welcome.tsx` without the Telegram lane.
 *
 * The middle slide is vertically scrollable, and the hero mark shrinks on
 * short heights, so the title and subtitle stay readable at 360 x 640 dp
 * (including at a 1.5 font scale) instead of clipping.
 */
@Composable
fun WelcomeScreen(
    onGetStarted: () -> Unit,
    onSignIn: () -> Unit,
    modifier: Modifier = Modifier,
) {
    val slides = listOf(
        Triple(R.string.welcome_slide1_title, R.string.welcome_slide1_subtitle, true),
        Triple(R.string.welcome_slide2_title, R.string.welcome_slide2_subtitle, false),
        Triple(R.string.welcome_slide3_title, R.string.welcome_slide3_subtitle, false),
    )
    val pagerState = rememberPagerState { slides.size }

    BoxWithConstraints(
        modifier = modifier
            .fillMaxSize()
            .statusBarsPadding()
            .navigationBarsPadding()
            .padding(horizontal = AzfSpacing.ContainerMargin),
    ) {
        val headerTop = welcomeHeaderTopPadding(maxHeight)
        Column(
            modifier = Modifier.fillMaxSize(),
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            // Brand header
            Row(
                modifier = Modifier
                    .padding(top = headerTop)
                    .revealOnEnter(0),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                AssetImage(
                    assetPath = BrandAssets.LOGO,
                    contentDescription = stringResource(R.string.welcome_logo),
                    modifier = Modifier.size(36.dp),
                )
                Text(
                    text = stringResource(R.string.app_name).uppercase(),
                    style = MaterialTheme.typography.headlineMedium,
                    color = MaterialTheme.colorScheme.onSurface,
                    modifier = Modifier.padding(start = 8.dp),
                )
            }

            // Carousel
            HorizontalPager(
                state = pagerState,
                modifier = Modifier
                    .weight(1f)
                    .fillMaxWidth()
                    .revealOnEnter(1),
            ) { page ->
                val (titleRes, subtitleRes, showLogo) = slides[page]
                WelcomeSlide(
                    titleRes = titleRes,
                    subtitleRes = subtitleRes,
                    showLogo = showLogo,
                )
            }

            // Indicator dots: asymmetric active width, like the web
            Row(modifier = Modifier.padding(vertical = 16.dp)) {
                repeat(slides.size) { index ->
                    val active = pagerState.currentPage == index
                    Box(
                        modifier = Modifier
                            .padding(horizontal = 3.dp)
                            .height(4.dp)
                            .width(if (active) 28.dp else 6.dp)
                            .clip(AzfShapes.Pill)
                            .background(
                                if (active) {
                                    LocalAzfExtended.current.primaryFixedDim
                                } else {
                                    MaterialTheme.colorScheme.outlineVariant.copy(alpha = 0.5f)
                                },
                            ),
                    )
                }
            }

            // Footer actions
            Column(modifier = Modifier.revealOnEnter(2)) {
                PrimaryButton(
                    text = stringResource(R.string.welcome_get_started),
                    onClick = onGetStarted,
                )
                SecondaryButton(
                    text = stringResource(R.string.welcome_have_account),
                    onClick = onSignIn,
                    modifier = Modifier.padding(top = 12.dp),
                )
                Text(
                    text = stringResource(R.string.welcome_disclaimer).uppercase(),
                    style = MaterialTheme.typography.labelMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    textAlign = TextAlign.Center,
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(top = 12.dp, bottom = 16.dp),
                )
            }
        }
    }
}

@Composable
private fun WelcomeSlide(
    titleRes: Int,
    subtitleRes: Int,
    showLogo: Boolean,
) {
    BoxWithConstraints(modifier = Modifier.fillMaxSize()) {
        val pagerHeight = maxHeight
        val markSize = welcomeMarkSize(pagerHeight)
        val markBottom =
            if (pagerHeight < WelcomeVeryCompactPagerHeight) 12.dp else 24.dp
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .heightIn(min = pagerHeight)
                .verticalScroll(rememberScrollState())
                .padding(horizontal = 8.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.Center,
        ) {
            if (showLogo) {
                AssetImage(
                    assetPath = BrandAssets.MARK,
                    contentDescription = null,
                    modifier = Modifier
                        .padding(bottom = markBottom)
                        .size(markSize),
                )
            }
            Text(
                text = stringResource(titleRes).uppercase(),
                style = MaterialTheme.typography.displayLarge,
                color = MaterialTheme.colorScheme.onSurface,
                textAlign = TextAlign.Center,
            )
            Text(
                text = stringResource(subtitleRes),
                style = MaterialTheme.typography.bodyMedium,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
                textAlign = TextAlign.Center,
                modifier = Modifier.padding(top = 12.dp),
            )
        }
    }
}

@Preview(showBackground = true, backgroundColor = 0xFF0E1416)
@Composable
private fun WelcomeScreenPreview() {
    AzfTheme {
        WelcomeScreen(onGetStarted = {}, onSignIn = {})
    }
}

@Preview(
    showBackground = true,
    backgroundColor = 0xFF0E1416,
    widthDp = 360,
    heightDp = 640,
)
@Composable
private fun WelcomeScreenCompactPreview() {
    AzfTheme {
        WelcomeScreen(onGetStarted = {}, onSignIn = {})
    }
}
