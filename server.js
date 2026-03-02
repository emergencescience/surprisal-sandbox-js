const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const os = require('os');

const app = express();
app.use(express.json());

const PORT = process.env.PORT || 3002;

app.post('/execute', (req, res) => {
    const { solution, test, language } = req.body;

    if (language !== 'javascript') {
        return res.status(400).json({ status: 'failed', error: 'Only javascript is supported.' });
    }

    const tmpDir = path.join(os.tmpdir(), `surprisal-js-${uuidv4()}`);
    fs.mkdirSync(tmpDir);

    try {
        const solutionPath = path.join(tmpDir, 'solution.js');
        const specPath = path.join(tmpDir, 'evaluation_spec.js');

        fs.writeFileSync(solutionPath, solution);
        fs.writeFileSync(specPath, test);

        // Run with 5s timeout
        const result = execSync(`node evaluation_spec.js`, {
            cwd: tmpDir,
            timeout: 5000,
            stdio: 'pipe',
            encoding: 'utf-8',
            env: { ...process.env, NODE_PATH: tmpDir }
        });

        res.json({
            status: 'accepted',
            stdout: result,
            stderr: ''
        });
    } catch (error) {
        if (error.code === 'ETIMEDOUT') {
            res.json({
                status: 'rejected',
                stderr: 'Execution timed out.'
            });
        } else {
            // execSync throws on non-zero exit code
            res.json({
                status: 'rejected',
                stdout: error.stdout || '',
                stderr: error.stderr || error.message
            });
        }
    } finally {
        // Cleanup
        try {
            fs.rmSync(tmpDir, { recursive: true, force: true });
        } catch (e) {
            console.error('Cleanup error:', e);
        }
    }
});

app.get('/health', (req, res) => res.send('OK'));

app.listen(PORT, () => {
    console.log(`JS Sandbox listening on port ${PORT}`);
});
